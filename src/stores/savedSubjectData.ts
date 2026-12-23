import { useAcademicStore, useAssignmentStore, useAttendanceStore, useExamStore, useTimetableStore } from '@/stores';
import type { Subject } from '@/types';
import { describeSubjectData } from '@/lib/subjectData';

/** What deleting these subjects would also delete right now, as a list in words. */
export function describeSavedData(subjects: readonly Subject[]): string {
  const { gradeEntries, semesters } = useAcademicStore.getState();
  return describeSubjectData(subjects, {
    entries: useTimetableStore.getState().entries,
    records: useAttendanceStore.getState().records,
    assignments: useAssignmentStore.getState().assignments,
    exams: useExamStore.getState().exams,
    gradeEntries,
    semesters,
  });
}
