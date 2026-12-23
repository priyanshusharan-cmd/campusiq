import assert from 'node:assert/strict';
import test from 'node:test';
import { answers, refusal, streamed } from './support/aiStreams.mjs';
import { createLoader } from './support/loadTs.mjs';

const KEYS = { google: 'AIza-test', claude: 'sk-ant-test', openai: 'sk-test' };
const HOSTS = { 'generativelanguage.googleapis.com': 'google', 'api.anthropic.com': 'claude', 'api.openai.com': 'openai', '192.168.1.52:11434': 'computer' };
const image = { mimeType: 'image/png', data: 'iVBORw0KGgo=' };

/** The assistant with stand-ins for the network, the keys and the settings. `reply` decides what a provider answers. */
function setUp({ order = ['google', 'claude', 'openai', 'computer'], keys = KEYS, reply, offline = true }) {
  const requests = [];
  const settings = { aiProviders: order.map((id) => ({ id, enabled: true })), aiModels: {}, macOllamaUrl: 'http://192.168.1.52:11434', basicOfflineHelp: offline };
  const load = createLoader({
    'expo/fetch': { fetch: async (url, options) => { const id = HOSTS[new URL(url).host]; const request = { id, url, headers: options.headers, body: JSON.parse(options.body) }; requests.push(request); return reply(request, requests.length); } },
    '@/platform/aiKeys': { getApiKey: async (id) => keys[id] ?? '' },
    '@/stores/useSettingsStore': { useSettingsStore: { getState: () => settings } },
    './contextBuilder': { buildAcademicContext: () => ({ subjects: ['saved-subject'] }) },
    './localAssistant': { askLocalAssistant: async () => ({ reply: 'From saved data' }) },
    './retryPauses': { RETRY_PAUSES: [0, 0, 0, 0, 0, 0], TRIES_BEFORE_NEXT: 3 },
  });
  return { ask: load('src/features/ai/services/aiService.ts').askCampusIQAI, requests };
}

test('each provider is asked in its own format and with its own key', async () => {
  const schema = { type: 'object', properties: {}, required: [], additionalProperties: false };
  for (const id of ['google', 'claude', 'openai', 'computer']) {
    const { ask, requests } = setUp({ order: [id], reply: () => answers[id]('{"message":"Done"}') });
    const { reply, provider } = await ask('Add this', image, () => {}, { structuredInstruction: 'Return JSON.', structuredSchema: schema });
    assert.deepEqual([reply, provider], ['{"message":"Done"}', id]);
    const [{ headers, body }] = requests;
    const sent = JSON.stringify(body);
    assert.ok(sent.includes(image.data) && sent.includes('Return JSON.'), `${id} gets the photo and the instruction`);
    const keysSent = Object.entries(KEYS).filter(([, key]) => JSON.stringify(headers).includes(key)).map(([owner]) => owner);
    assert.deepEqual(keysSent, id === 'computer' ? [] : [id], `${id} only sees its own key`);
  }
});

test('Claude and ChatGPT requests follow their documented formats', async () => {
  const schema = { type: 'object' };
  const claude = setUp({ order: ['claude'], reply: () => answers.claude('{}') });
  await claude.ask('Add this', image, () => {}, { structuredInstruction: 'JSON', structuredSchema: schema });
  const { body, headers } = claude.requests[0];
  assert.equal(headers['anthropic-version'], '2026-10-21');
  assert.equal(body.model, 'claude-opus-5-6');
  assert.deepEqual(body.output_config, { effort: 'low', format: { type: 'json_schema', schema } });
  assert.deepEqual(body.messages[0].content[0], { type: 'image', source: { type: 'base64', media_type: 'image/png', data: image.data } });
  assert.ok(!('temperature' in body) && !('thinking' in body), 'both are refused by current models');

  const openai = setUp({ order: ['openai'], reply: () => answers.openai('{}') });
  await openai.ask('And now?', image, () => {}, { structuredInstruction: 'JSON', structuredSchema: schema, history: [{ role: 'user', content: 'Hello' }, { role: 'assistant', content: 'Hi' }] });
  const sent = openai.requests[0].body;
  assert.equal(sent.store, false);
  assert.deepEqual(sent.text.format, { type: 'json_schema', name: 'campusiq', schema, strict: true });
  assert.deepEqual(sent.input[1], { role: 'assistant', content: 'Hi' });
  assert.deepEqual(sent.input[2].content[1], { type: 'input_image', image_url: `data:image/png;base64,${image.data}`, detail: 'high' });
});

test('a busy provider is asked again, then the next one in the order answers and says why', async () => {
  const { ask, requests } = setUp({ order: ['google', 'claude'], reply: ({ id }) => (id === 'google' ? refusal(503, 'high demand') : answers.claude('Hello')) });
  const { reply, provider, notice, isFallback } = await ask('Hello', undefined, () => {});
  assert.deepEqual([reply, provider, isFallback], ['Hello', 'claude', true]);
  assert.equal(notice, 'Gemma is very busy right now. Claude answered instead.');
  const models = requests.filter(({ id }) => id === 'google').map(({ url }) => url.match(/models\/([^:]+)/)[1]);
  assert.deepEqual(models, ['gemma-4-26b-a4b-it', 'gemma-4-31b-it', 'gemma-4-26b-a4b-it'], 'both Gemma models get a chance');
});

test('the order decides, and providers without a key are skipped', async () => {
  const { ask, requests } = setUp({ order: ['openai', 'claude', 'google'], keys: { claude: KEYS.claude, google: KEYS.google }, reply: ({ id }) => answers[id]('Hello') });
  assert.equal((await ask('Hello', undefined, () => {})).provider, 'claude');
  assert.deepEqual(requests.map(({ id }) => id), ['claude']);
});

test('a problem that trying again cannot solve costs one request and is explained', async () => {
  const cases = [
    ['claude', refusal(400, 'Your credit balance is too low to access the Anthropic API.', 'invalid_request_error'), /Your Claude account has no credit left/],
    ['openai', refusal(429, 'You exceeded your current quota: insufficient_quota'), /Your ChatGPT account has no credit left/],
    ['openai', refusal(401, 'Incorrect API key'), /ChatGPT didn't accept your key/],
    ['google', refusal(400, 'API key not valid'), /Gemma didn't accept your key/],
    ['claude', streamed('data: {"type":"message_delta","delta":{"stop_reason":"refusal"}}\n\n'), /Claude declined to answer this/],
    ['claude', streamed('data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"{"}}\n\ndata: {"type":"message_delta","delta":{"stop_reason":"max_tokens"}}\n\n'), /was cut short/],
  ];
  for (const [id, response, message] of cases) {
    const { ask, requests } = setUp({ order: [id], reply: () => response });
    await assert.rejects(ask('Add this', undefined, () => {}, { structuredInstruction: 'JSON' }), message);
    assert.ok(requests.length <= (id === 'google' ? 3 : 1), `${id}: ${requests.length} requests`);
  }
});

test('a limit on one Gemma model still leaves the other', async () => {
  const { ask } = setUp({ order: ['google'], reply: ({ url }) => (url.includes('26b') ? refusal(429, 'rate limit') : answers.google('Hello')) });
  assert.equal((await ask('Hello', undefined, () => {})).model, 'gemma-4-31b-it');
});

test('without any AI, simple questions are answered from the saved data and photos are not', async () => {
  const { ask, requests } = setUp({ order: ['google'], keys: {}, reply: () => assert.fail('nothing may be sent') });
  assert.deepEqual(await ask('How many classes can I skip?', undefined, () => {}), { reply: 'From saved data', provider: 'calculations', isFallback: true, notice: 'Open questions need AI. Add a key in Settings.' });
  await assert.rejects(ask('Read this', image, () => {}), /Your photo wasn't read/);
  assert.equal(requests.length, 0);
});

test('reading a photo leaves the saved data out of the request', async () => {
  const { ask, requests } = setUp({ order: ['claude'], reply: () => answers.claude('{}') });
  await ask('Add my timetable', image, () => {}, { structuredInstruction: 'Read it.', isExtraction: true });
  assert.ok(!JSON.stringify(requests[0].body).includes('saved-subject'));
});

test('the saved order survives, and the switches of older versions become an order', () => {
  const { restoreProviders, moveProvider } = createLoader()('src/lib/aiProviders.ts');
  const enabled = (list) => list.map(({ id, enabled }) => `${id}:${enabled}`).join(' ');
  assert.equal(enabled(restoreProviders({})), 'google:true claude:true openai:true computer:true');
  assert.equal(enabled(restoreProviders({ cloudAiEnabled: false, useOfflineAIFallback: true })), 'google:false claude:true openai:true computer:true');
  assert.equal(enabled(restoreProviders({ aiProviders: [{ id: 'openai', enabled: false }, { id: 'openai', enabled: true }, { id: 'unknown', enabled: true }, null] })), 'openai:false google:true claude:true computer:true');
  const order = restoreProviders({});
  assert.equal(moveProvider(order, 'openai', -1).map(({ id }) => id).join(), 'google,openai,claude,computer');
  assert.equal(moveProvider(order, 'google', -1).map(({ id }) => id).join(), 'google,claude,openai,computer');
});

test('a key pasted under the wrong provider is recognised', () => {
  const { getKeyMismatch } = createLoader({ '@/components/ui/Icon': {} })('src/features/ai/providers/catalog.ts');
  assert.equal(getKeyMismatch('claude', 'sk-ant-abc'), undefined);
  assert.equal(getKeyMismatch('openai', 'sk-proj-abc'), undefined);
  assert.equal(getKeyMismatch('google', 'AQ.abc'), undefined);
  assert.equal(getKeyMismatch('openai', 'sk-ant-abc'), 'This is a Claude key. Add it under Claude.');
  assert.match(getKeyMismatch('google', 'hello'), /doesn't look like a Gemma key/);
});
