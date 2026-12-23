import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import type { AiProviderId } from '@/lib/aiProviders';
import { getApiKey, type KeyProvider } from '@/platform/aiKeys';
import { useSettingsStore } from '@/stores';

const KEY_PROVIDERS: readonly KeyProvider[] = ['google', 'claude', 'openai'];

/** The student's AI providers in order, and which of them are set up. Checked again when the screen comes back into view. */
export function useAiProviders() {
  const choices = useSettingsStore((s) => s.aiProviders);
  const address = useSettingsStore((s) => s.macOllamaUrl);
  const setChoices = useSettingsStore((s) => s.setAiProviders);
  const [withKey, setWithKey] = useState<readonly KeyProvider[]>([]);

  const refresh = useCallback(async () => {
    const keys = await Promise.all(KEY_PROVIDERS.map((id) => getApiKey(id).catch(() => '')));
    setWithKey(KEY_PROVIDERS.filter((_, index) => keys[index] !== ''));
  }, []);
  useFocusEffect(useCallback(() => void refresh(), [refresh]));

  const isSetUp = (id: AiProviderId) => (id === 'computer' ? address !== '' : withKey.includes(id));
  return {
    choices,
    setChoices,
    isSetUp,
    /** Those that can answer now. The first one is asked first. */
    ready: choices.filter(({ id, enabled }) => enabled && isSetUp(id)).map(({ id }) => id),
    refresh,
  };
}
