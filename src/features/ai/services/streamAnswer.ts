import { fetch } from 'expo/fetch';
import { ProviderError } from '../providers/problems';
import { isRepetitiveReply } from './conversation';
import { requestControl, throwIfCancelled } from './requestControl';

/** What one event of a stream adds to the answer. */
export interface AnswerPart {
  text?: string;
  /** Set by the last event. `cut` means the model ran out of room. */
  end?: 'complete' | 'cut';
}

interface StreamOptions<Event> {
  url: string;
  headers?: Record<string, string>;
  body: unknown;
  readEvent: (event: Event) => AnswerPart;
  /** Server-sent events, or one JSON object on each line. */
  framing?: 'events' | 'lines';
  timeout: number;
  /** For answers that are useless when a part is missing, such as JSON. */
  needsAll: boolean;
  /** Called with the whole answer so far. */
  onText: (text: string) => void;
  signal?: AbortSignal;
}

const UPDATE_EVERY = 40;

/** The reason a provider gives for refusing a request. Every provider wraps it in `error`. */
async function readRefusal(response: { status: number; text?: () => Promise<string> }): Promise<ProviderError> {
  const raw = (await response.text?.().catch(() => '')) ?? '';
  try {
    const { error } = JSON.parse(raw) as { error?: { message?: string; code?: unknown } };
    return new ProviderError(response.status, [error?.code, error?.message].filter(Boolean).join(' '));
  } catch {
    return new ProviderError(response.status);
  }
}

/** Sends a request and puts the streamed answer together, whatever way the network cuts it into pieces. */
export async function streamAnswer<Event>({ url, headers, body, readEvent, framing = 'events', timeout, needsAll, onText, signal }: StreamOptions<Event>): Promise<string> {
  const { controller, dispose } = requestControl(timeout, signal);
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  let answer = '';
  let end: AnswerPart['end'];
  let lastUpdate = 0;
  const cancelReader = () => void reader?.cancel().catch(() => {});
  controller.signal.addEventListener('abort', cancelReader);

  const consume = (payload: string) => {
    throwIfCancelled(signal);
    if (!payload.trim() || payload === '[DONE]') return;
    const part = readEvent(JSON.parse(payload));
    answer += part.text ?? '';
    end = part.end ?? end;
    if (isRepetitiveReply(answer)) {
      const error = new Error('The answer started repeating itself, so it was stopped. Nothing was saved. Try again in a new chat.');
      error.name = 'RepetitionError';
      throw error;
    }
    if (answer && Date.now() - lastUpdate >= UPDATE_EVERY) {
      onText(answer);
      lastUpdate = Date.now();
    }
  };

  let eventData: string[] = [];
  const readLine = (raw: string) => {
    const line = raw.replace(/\r$/, '');
    if (framing === 'lines') consume(line);
    else if (line.startsWith('data:')) eventData.push(line.slice(5).trimStart());
    else if (line === '') {
      consume(eventData.join('\n'));
      eventData = [];
    }
  };

  try {
    const response = await fetch(url, { method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
    throwIfCancelled(signal);
    if (!response.ok) throw await readRefusal(response);
    if (!response.body) throw new Error('Incomplete response');
    reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (let done = false; !done; ) {
      const chunk = await reader.read();
      done = chunk.done;
      throwIfCancelled(signal);
      if (controller.signal.aborted) throw new Error('Request timed out.');
      buffer += chunk.done ? decoder.decode() : decoder.decode(chunk.value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      lines.forEach(readLine);
    }
    if (buffer) readLine(buffer);
    if (eventData.length > 0) consume(eventData.join('\n'));

    if (end === 'cut' && needsAll) throw new Error('Cut short');
    if (!end || !answer.trim()) throw new Error('Incomplete response');
    onText(answer.trim());
    return answer.trim();
  } catch (error) {
    throw controller.signal.aborted && !signal?.aborted ? new Error('Request timed out.') : error;
  } finally {
    dispose();
    controller.signal.removeEventListener('abort', cancelReader);
    if (reader && !end) await reader.cancel().catch(() => {});
    controller.abort();
    reader?.releaseLock();
  }
}
