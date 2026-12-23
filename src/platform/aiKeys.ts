import * as SecureStore from 'expo-secure-store';
import type { AiProviderId } from '@/lib/aiProviders';

export type KeyProvider = Exclude<AiProviderId, 'computer'>;

/** Keys only ever come from the student. None is built into the app. */
const NAMES: Record<KeyProvider, string> = {
  google: 'campusiq.google-api-key',
  claude: 'campusiq.claude-api-key',
  openai: 'campusiq.openai-api-key',
};

export const getApiKey = async (provider: KeyProvider): Promise<string> => (await SecureStore.getItemAsync(NAMES[provider])) ?? '';

/** Saves a key in the phone's secure storage. Empty text removes it. */
export async function setApiKey(provider: KeyProvider, value: string): Promise<void> {
  const key = value.trim();
  if (!key) return SecureStore.deleteItemAsync(NAMES[provider]);
  await SecureStore.setItemAsync(NAMES[provider], key, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
}

export const removeAllApiKeys = async (): Promise<void> => {
  await Promise.all(Object.values(NAMES).map((name) => SecureStore.deleteItemAsync(name)));
};
