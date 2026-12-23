import { showToast } from '@/components/ui';
import { useTimetableStore } from '@/stores';
import type { ID } from '@/types';

/** Takes a class out of the timetable, with Undo. Its attendance marks stay saved, so Undo brings everything back. */
export function deleteClass(id: ID): void {
  const { entries, removeEntry } = useTimetableStore.getState();
  const entry = entries.find((item) => item.id === id);
  if (!entry) return;

  removeEntry(id);
  showToast('Class deleted', {
    label: 'Undo',
    onPress: () => {
      const { entries: current, loadEntries } = useTimetableStore.getState();
      loadEntries([...current, entry]);
    },
  });
}
