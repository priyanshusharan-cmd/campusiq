import { useSettingsStore } from '@/stores/useSettingsStore';
import { prepareOffline } from '../offline/prepareOffline';
import { getReadyProviders } from '../providers';
import { prepareAcademicActions } from './academicActions';
import { actionCount } from './actionDraft';

type Prepare = typeof prepareAcademicActions;

/**
 * Prepares the changes a message asks for. Nothing is saved.
 * Marks and holidays can also be prepared from the saved data, when there is no AI or none answers.
 */
export const prepareChanges: Prepare = async (query, image, history, signal, onProgress, pendingDraft) => {
  const canWorkOffline = !image && !pendingDraft && useSettingsStore.getState().basicOfflineHelp;
  const prepareFromSavedData = (notice?: string): Awaited<ReturnType<Prepare>> => {
    const draft = prepareOffline(query);
    return { draft, reply: draft.message, provider: 'calculations', isFallback: true, notice };
  };
  if (canWorkOffline && (await getReadyProviders()).length === 0) return prepareFromSavedData();
  try {
    return await prepareAcademicActions(query, image, history, signal, onProgress, pendingDraft);
  } catch (error) {
    if (signal?.aborted || !canWorkOffline) throw error;
    const prepared = prepareFromSavedData(error instanceof Error ? error.message.replace(/ Nothing was changed\.$/, '') : undefined);
    if (actionCount(prepared.draft) === 0) throw error;
    return prepared;
  }
};
