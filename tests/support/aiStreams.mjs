/** A fetch response that streams text in small pieces, the way a slow network does. */
export function streamed(text, chunkSize = 7) {
  const bytes = new TextEncoder().encode(text);
  let offset = 0;
  return { ok: true, status: 200, body: { getReader: () => ({
    read: async () => (offset >= bytes.length ? { done: true } : { done: false, value: bytes.slice(offset, (offset += chunkSize)) }),
    cancel: async () => {},
    releaseLock() {},
  }) } };
}

const events = (list) => list.map((event) => `data: ${JSON.stringify(event)}\n\n`).join('');
const halves = (text) => [text.slice(0, text.length / 2), text.slice(text.length / 2)];

/** The same answer in each provider's own format. */
export const answers = {
  google: (text) => streamed(events([{ candidates: [{ content: { parts: [{ text: 'thinking', thought: true }] } }] }, ...halves(text).map((part) => ({ candidates: [{ content: { parts: [{ text: part }] } }] })), { candidates: [{ finishReason: 'STOP' }] }]), 900),
  claude: (text) => streamed(events([{ type: 'message_start', message: {} }, ...halves(text).map((part) => ({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: part } })), { type: 'message_delta', delta: { stop_reason: 'end_turn' } }, { type: 'message_stop' }]), 900),
  openai: (text) => streamed(events([{ type: 'response.created' }, ...halves(text).map((delta) => ({ type: 'response.output_text.delta', delta })), { type: 'response.completed', response: {} }]), 900),
  computer: (text) => streamed(halves(text).map((content, index) => JSON.stringify({ message: { content }, done: index === 1 })).join('\n') + '\n', 900),
};

export const refusal = (status, message = '', type = '') => ({ ok: false, status, text: async () => JSON.stringify({ error: { type, message } }) });
