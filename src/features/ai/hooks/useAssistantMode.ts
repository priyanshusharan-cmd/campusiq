import { useSettingsStore } from '@/stores';
import { getAssistantMode } from '../assistantModes';

export function useAssistantMode() {
  const cloudAiEnabled = useSettingsStore((s) => s.cloudAiEnabled);
  const useOfflineAIFallback = useSettingsStore((s) => s.useOfflineAIFallback);
  const setMode = useSettingsStore((s) => s.setAiMode);
  return { mode: getAssistantMode({ cloudAiEnabled, useOfflineAIFallback }), setMode };
}
