import { showToast } from '@/components/ui';
import { useExamStore } from '@/stores';
import type { ID } from '@/types';

/** Deletes an exam, with Undo. */
export function deleteExam(id: ID): void {
  const { exams, removeExam } = useExamStore.getState();
  const exam = exams.find((item) => item.id === id);
  if (!exam) return;

  removeExam(id);
  showToast('Exam deleted', {
    label: 'Undo',
    onPress: () => {
      const { exams: current, loadExams } = useExamStore.getState();
      loadExams([...current, exam]);
    },
  });
}
