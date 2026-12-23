import type { AiProviderId } from '@/lib/aiProviders';

export type KeyProvider = Exclude<AiProviderId, 'computer'>;

/** A browser has no safe place for a key, so it lives in memory until the page is reloaded. */
const keys = new Map<KeyProvider, string>();

export const getApiKey = async (provider: KeyProvider): Promise<string> => keys.get(provider) ?? '';

export async function setApiKey(provider: KeyProvider, value: string): Promise<void> {
  const key = value.trim();
  if (key) keys.set(provider, key);
  else keys.delete(provider);
}

export const removeAllApiKeys = async (): Promise<void> => keys.clear();
