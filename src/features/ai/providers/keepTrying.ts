import { throwIfCancelled } from '../services/requestControl';
import { getProblem } from './problems';
import { RETRY_PAUSES, TRIES_BEFORE_NEXT } from './retryPauses';

/** Waiting for an answer uses up quota, unlike a refusal, so only a second one is started. */
const MAX_TIMEOUTS = 2;

function pause(milliseconds: number, signal?: AbortSignal): Promise<void> {
  if (milliseconds === 0) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, milliseconds);
    const stop = () => {
      clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener('abort', stop, { once: true });
  });
}

interface Attempts<Result> {
  /** Asked in turn. One can be overloaded while another still answers. */
  models: readonly string[];
  send: (model: string) => Promise<Result>;
  /** Whether another provider can take over. */
  hasNext: boolean;
  onRetry: () => void;
  signal?: AbortSignal;
}

/** Repeats a request while the provider is busy. Anything else fails at once, because trying again cannot help. */
export async function keepTrying<Result>({ models, send, hasNext, onRetry, signal }: Attempts<Result>): Promise<Result> {
  const usable = [...models];
  const pauses = hasNext ? RETRY_PAUSES.slice(0, TRIES_BEFORE_NEXT) : RETRY_PAUSES;
  let timeouts = 0;
  let lastError: unknown;

  for (const [attempt, milliseconds] of pauses.entries()) {
    if (attempt > 0) {
      onRetry();
      await pause(milliseconds, signal);
    }
    throwIfCancelled(signal);
    const model = usable[attempt % usable.length];
    try {
      return await send(model);
    } catch (error) {
      throwIfCancelled(signal);
      lastError = error;
      if (error instanceof Error && error.message === 'Request timed out.') timeouts += 1;
      const problem = getProblem(error);
      // Limits are counted per model.
      if (problem === 'limit' && usable.length > 1) usable.splice(usable.indexOf(model), 1);
      else if (problem !== 'busy' || timeouts >= MAX_TIMEOUTS) throw error;
    }
  }
  throw lastError;
}
