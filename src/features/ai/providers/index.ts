import type { AiProviderId } from '@/lib/aiProviders';
import { getApiKey } from '@/platform/aiKeys';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getModel } from './catalog';
import { askClaude } from './claude';
import { askComputer } from './computer';
import { askGoogle } from './google';
import { askOpenAi } from './openai';
import type { AskModel, ModelAccess } from './types';

export const ASK: Record<AiProviderId, AskModel> = { google: askGoogle, claude: askClaude, openai: askOpenAi, computer: askComputer };

export type ReadyProvider = { id: AiProviderId } & Omit<ModelAccess, 'hasNext'>;

/** The providers that can answer now, in the student's order: switched on, and with a key or an address. */
export async function getReadyProviders(): Promise<ReadyProvider[]> {
  const { aiProviders, aiModels, macOllamaUrl } = useSettingsStore.getState();
  const access = await Promise.all(
    aiProviders
      .filter(({ enabled }) => enabled)
      .map(async ({ id }): Promise<ReadyProvider> => ({
        id,
        // A key that cannot be read is the same as no key.
        credential: id === 'computer' ? macOllamaUrl : await getApiKey(id).catch(() => ''),
        model: id === 'claude' || id === 'openai' ? getModel(id, aiModels) : undefined,
      })),
  );
  return access.filter(({ credential }) => Boolean(credential));
}
