import { showToast } from '@/components/ui';
import { useAssignmentStore } from '@/stores';
import type { ID } from '@/types';

/** Deletes an assignment, with Undo. */
export function deleteAssignment(id: ID): void {
  const { assignments, removeAssignment } = useAssignmentStore.getState();
  const assignment = assignments.find((item) => item.id === id);
  if (!assignment) return;

  removeAssignment(id);
  showToast('Assignment deleted', {
    label: 'Undo',
    onPress: () => {
      const { assignments: current, loadAssignments } = useAssignmentStore.getState();
      loadAssignments([...current, assignment]);
    },
  });
}
