import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { getGoogleApiKey } from '@/platform/googleApiKey';
import { useSettingsStore } from '@/stores';

/** Whether any Gemma model is set up for the chosen mode. Checked again when the student returns from settings. */
export function useHasModel(): boolean {
  const cloudAiEnabled = useSettingsStore((s) => s.cloudAiEnabled);
  const usesComputer = useSettingsStore((s) => s.useOfflineAIFallback && s.macOllamaUrl !== '');
  const [hasKey, setHasKey] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getGoogleApiKey()
        .then((key) => active && setHasKey(key !== ''))
        .catch(() => active && setHasKey(false));
      return () => {
        active = false;
      };
    }, []),
  );

  return (cloudAiEnabled && hasKey) || usesComputer;
}
