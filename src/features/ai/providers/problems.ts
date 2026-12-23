import type { AiProviderId } from '@/lib/aiProviders';
import { PROVIDERS } from './catalog';

/** A request that failed, with the HTTP status and the reason the provider gave. */
export class ProviderError extends Error {
  constructor(
    readonly status: number,
    readonly detail = '',
  ) {
    super(`HTTP ${status}`);
    this.name = 'ProviderError';
  }
}

export type Problem = 'busy' | 'limit' | 'credit' | 'key' | 'model' | 'request' | 'refused' | 'cut' | 'unreachable';

const NO_CREDIT = /credit balance|insufficient_quota|billing/i;

export function getProblem(error: unknown): Problem {
  if (error instanceof ProviderError) {
    if (error.status === 402 || NO_CREDIT.test(error.detail)) return 'credit';
    if (error.status === 429) return 'limit';
    if (error.status === 401 || error.status === 403) return 'key';
    // Google answers 400 instead of 401 when a key is wrong.
    if (error.status === 400 && /api key/i.test(error.detail)) return 'key';
    if (error.status === 404) return 'model';
    if (error.status >= 500) return 'busy';
    return 'request';
  }
  const message = error instanceof Error ? error.message : '';
  if (message === 'Refused') return 'refused';
  if (message === 'Cut short') return 'cut';
  return /timed out|incomplete/i.test(message) ? 'busy' : 'unreachable';
}

const EXPLANATIONS: Record<Problem, (name: string) => string> = {
  busy: (name) => `${name} is very busy right now.`,
  limit: (name) => `You reached your ${name} limit for now.`,
  credit: (name) => `Your ${name} account has no credit left.`,
  key: (name) => `${name} didn't accept your key.`,
  model: (name) => `Your ${name} key can't use this model. Pick another one in Settings.`,
  request: (name) => `${name} couldn't read this request.`,
  refused: (name) => `${name} declined to answer this.`,
  cut: (name) => `The answer from ${name} was cut short.`,
  unreachable: (name) => `${name} can't be reached. Check your internet connection.`,
};

export function explainProblem(id: AiProviderId, error: unknown): string {
  const problem = getProblem(error);
  if (id === 'computer' && (problem === 'unreachable' || problem === 'busy')) return "Your computer can't be reached. Check its address and Wi-Fi, and that Ollama is running.";
  return EXPLANATIONS[problem](PROVIDERS[id].name);
}
