import { streamAnswer, type AnswerPart } from '../services/streamAnswer';
import { ProviderError } from './problems';
import { identify, type AskModel } from './types';

export const LOCAL_MODEL = 'gemma4:e4b-it-qat';

const PRIVATE_HOST = /^(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|[a-z0-9-]+\.local)$/i;

/** Checks an address and completes it with Ollama's port. Plain HTTP is only allowed inside the student's own network. */
export function normalizeAddress(value: string): string {
  const input = value.trim();
  if (!input) throw new Error("Enter your computer's Wi-Fi address first.");
  const url = new URL(input.includes('://') ? input : `http://${input}`);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && PRIVATE_HOST.test(url.hostname))) throw new Error('Use a private Wi-Fi address or a trusted HTTPS address.');
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error('Enter the address only, without a path, password or query.');
  if (!url.port && url.protocol === 'http:') url.port = '11434';
  return url.origin;
}

interface OllamaEvent {
  error?: string;
  message?: { content?: string };
  done?: boolean;
  done_reason?: string;
}

function readEvent({ error, message, done, done_reason: reason }: OllamaEvent): AnswerPart {
  if (error) throw new ProviderError(500, error);
  return { text: message?.content, end: !done ? undefined : reason === 'length' ? 'cut' : 'complete' };
}

/** Always streamed, so that closing the connection also stops the model. */
export const askComputer: AskModel = async ({ turns, json, onText, signal }, { credential }) => {
  const body = {
    model: LOCAL_MODEL,
    messages: identify(turns, `Gemma 4, model ${LOCAL_MODEL}, running on the student's own computer`).map(({ role, content, image }) => ({ role, content, ...(image ? { images: [image.data] } : {}) })),
    stream: true,
    think: false,
    ...(json ? { format: json.schema ?? 'json' } : {}),
    options: { temperature: json ? 0 : 0.3, num_predict: json ? 8192 : 512, num_ctx: json || turns.length > 1 ? 16384 : 8192 },
    keep_alive: '5m',
  };
  const text = await streamAnswer({ url: `${normalizeAddress(credential)}/api/chat`, body, readEvent, framing: 'lines', timeout: json ? 180_000 : 90_000, needsAll: json !== undefined, onText, signal });
  return { text, model: LOCAL_MODEL };
};
