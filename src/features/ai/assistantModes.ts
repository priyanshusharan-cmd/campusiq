import type { IconName } from '@/components/ui/Icon';

/** The value `setAiMode` takes. `offline` answers without any AI model. */
export type AssistantMode = 'automatic' | 'google' | 'mac' | 'offline';

interface AssistantModeInfo {
  value: AssistantMode;
  label: string;
  description: string;
  icon: IconName;
}

export const ASSISTANT_MODES: readonly AssistantModeInfo[] = [
  { value: 'automatic', label: 'Automatic', description: 'Google first, your computer as backup', icon: 'swap-horizontal-outline' },
  { value: 'google', label: 'Gemma Cloud', description: 'Runs at Google, needs a free key', icon: 'cloud-outline' },
  { value: 'mac', label: 'Gemma Local', description: 'Runs on your computer, over Wi-Fi', icon: 'desktop-outline' },
  { value: 'offline', label: 'Without AI', description: 'Simple answers from your saved data', icon: 'calculator-outline' },
];

/** The settings store keeps the mode as two switches. */
export function getAssistantMode({ cloudAiEnabled, useOfflineAIFallback }: { cloudAiEnabled: boolean; useOfflineAIFallback: boolean }): AssistantModeInfo {
  const value: AssistantMode = cloudAiEnabled ? (useOfflineAIFallback ? 'automatic' : 'google') : useOfflineAIFallback ? 'mac' : 'offline';
  return ASSISTANT_MODES.find((mode) => mode.value === value) ?? ASSISTANT_MODES[0];
}
