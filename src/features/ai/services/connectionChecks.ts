import type { KeyProvider } from '@/platform/aiKeys';
import { MODELS, PROVIDERS } from '../providers/catalog';
import { CLAUDE_MESSAGES_URL, getClaudeHeaders, getClaudeModelUrl } from '../providers/claude';
import { LOCAL_MODEL, normalizeAddress } from '../providers/computer';
import { GEMMA_MODELS, getGoogleHeaders, getGoogleModelUrl } from '../providers/google';
import { getOpenAiHeaders, getOpenAiModelUrl, OPENAI_RESPONSES_URL } from '../providers/openai';
import { explainProblem, ProviderError } from '../providers/problems';

const TIMEOUT = 20_000;

async function requestJson(url: string, headers?: Record<string, string>, body?: unknown): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(url, { method: body ? 'POST' : 'GET', headers: body ? { ...headers, 'Content-Type': 'application/json' } : headers, body: body ? JSON.stringify(body) : undefined, signal: controller.signal });
    if (!response.ok) throw new ProviderError(response.status, await response.text().catch(() => ''));
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

const LOOKUPS: Record<KeyProvider, (key: string, model?: string) => [url: string, headers: Record<string, string>]> = {
  google: (key) => [getGoogleModelUrl(GEMMA_MODELS[0]), getGoogleHeaders(key)],
  claude: (key, model = '') => [getClaudeModelUrl(model), getClaudeHeaders(key)],
  openai: (key, model = '') => [getOpenAiModelUrl(model), getOpenAiHeaders(key)],
};

/** One word to the cheapest model. Only an answer shows that an account has credit, and this one costs next to nothing. */
const GREETINGS: Partial<Record<KeyProvider, { url: string; body: unknown }>> = {
  claude: { url: CLAUDE_MESSAGES_URL, body: { model: MODELS.claude[2].value, max_tokens: 1, messages: [{ role: 'user', content: 'Hi' }] } },
  openai: { url: OPENAI_RESPONSES_URL, body: { model: MODELS.openai[2].value, max_output_tokens: 16, store: false, input: 'Hi' } },
};

/** Looks up the model with the key, which costs nothing. Providers that charge are also asked for one word. */
export async function checkKey(provider: KeyProvider, key: string, model?: string): Promise<string> {
  const { name } = PROVIDERS[provider];
  try {
    const [url, headers] = LOOKUPS[provider](key, model);
    await requestJson(url, headers);
    const greeting = GREETINGS[provider];
    if (greeting) await requestJson(greeting.url, headers, greeting.body);
  } catch (error) {
    throw new Error(explainProblem(provider, error));
  }
  return `Connected. ${name} is ready to answer.`;
}

const hasModels = (data: unknown): data is { models: { name?: string; model?: string }[] } => typeof data === 'object' && data !== null && 'models' in data && Array.isArray(data.models);

/** Reads the list of installed models, without generating anything. */
export async function checkComputer(address: string): Promise<string> {
  const url = `${normalizeAddress(address)}/api/tags`;
  const data = await requestJson(url).catch(() => {
    throw new Error("This address doesn't answer. Check that Ollama is running and that both devices use the same Wi-Fi.");
  });
  if (!hasModels(data)) throw new Error('Something answers at this address, but it is not Ollama.');
  if (!data.models.some(({ name, model }) => name === LOCAL_MODEL || model === LOCAL_MODEL)) throw new Error(`Ollama is running, but ${LOCAL_MODEL} is not installed.`);
  return 'Connected. Gemma is installed on your computer.';
}
