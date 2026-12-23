/** Who can answer for the assistant. `computer` is the student's own machine running Ollama. */
export type AiProviderId = 'google' | 'claude' | 'openai' | 'computer';

export interface AiProviderChoice {
  id: AiProviderId;
  enabled: boolean;
}

/** In the order they are asked. One without a key or an address is skipped, so all can start enabled. */
export const DEFAULT_AI_PROVIDERS: readonly AiProviderChoice[] = [
  { id: 'google', enabled: true },
  { id: 'claude', enabled: true },
  { id: 'openai', enabled: true },
  { id: 'computer', enabled: true },
];

const isChoice = (value: unknown): value is AiProviderChoice =>
  typeof value === 'object' && value !== null && 'id' in value && 'enabled' in value && typeof value.enabled === 'boolean' && DEFAULT_AI_PROVIDERS.some(({ id }) => id === value.id);

/** The saved order with every provider exactly once. Versions before the order had two switches instead. */
export function restoreProviders(saved: Record<string, unknown>): AiProviderChoice[] {
  if (Array.isArray(saved.aiProviders)) {
    const choices = saved.aiProviders.filter(isChoice).filter(({ id }, index, all) => all.findIndex((other) => other.id === id) === index);
    return [...choices, ...DEFAULT_AI_PROVIDERS.filter(({ id }) => !choices.some((choice) => choice.id === id))];
  }
  const switches: Partial<Record<AiProviderId, unknown>> = { google: saved.cloudAiEnabled, computer: saved.useOfflineAIFallback };
  return DEFAULT_AI_PROVIDERS.map(({ id }) => ({ id, enabled: switches[id] !== false }));
}

export function moveProvider(choices: readonly AiProviderChoice[], id: AiProviderId, by: -1 | 1): AiProviderChoice[] {
  const from = choices.findIndex((choice) => choice.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= choices.length) return [...choices];
  const next = [...choices];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
