import { showToast } from '@/components/ui';
import { useSubjectStore } from '@/stores';
import type { Subject } from '@/types';
import { confirmAction } from '@/utils/confirm';
import { describeSavedData } from '@/stores/savedSubjectData';

/** Asks first, listing everything that goes. `beforeDelete` lets a screen about this subject close in time. */
export async function deleteSubject(subject: Subject, beforeDelete?: () => void): Promise<void> {
  const linked = describeSavedData([subject]);
  const confirmed = await confirmAction({
    title: `Delete ${subject.name}?`,
    message: `${linked ? `This also deletes its ${linked}. ` : ''}You cannot undo this.`,
    confirmLabel: 'Delete subject',
    destructive: true,
  });
  if (!confirmed) return;
  beforeDelete?.();
  useSubjectStore.getState().removeSubject(subject.id);
  showToast(`${subject.name} deleted`);
}
