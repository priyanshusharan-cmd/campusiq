import { useAcademicStore, useAssignmentStore, useAttendanceStore, useExamStore, useProfileStore, useSettingsStore, useSubjectStore, useTimetableStore } from '@/stores';

/** Everything CampusIQ has saved, except the Google key, which never leaves its own storage. */
export function getSavedData() {
  const { semesters, gradeEntries, gradeScheme } = useAcademicStore.getState();
  const { entries: timetable, events } = useTimetableStore.getState();
  return {
    profile: useProfileStore.getState().profile,
    subjects: useSubjectStore.getState().subjects,
    timetable,
    events,
    attendance: useAttendanceStore.getState().records,
    assignments: useAssignmentStore.getState().assignments,
    exams: useExamStore.getState().exams,
    academic: { semesters, gradeEntries, gradeScheme },
    settings: useSettingsStore.getState(),
  };
}

type SavedData = ReturnType<typeof getSavedData>;

const count = (items: readonly unknown[], one: string, many = `${one}s`) => (items.length === 0 ? null : `${items.length} ${items.length === 1 ? one : many}`);

/** What deleting everything removes, item by item. */
export function describeSavedData({ profile, subjects, timetable, events, attendance, assignments, exams, academic }: SavedData): string[] {
  return [
    profile ? (profile.avatarUri ? 'Your profile and photo' : 'Your profile') : null,
    count(subjects, 'subject'),
    count(timetable, 'class', 'classes'),
    count(attendance, 'attendance mark'),
    count(Object.keys(events), 'holiday or exam day', 'holidays and exam days'),
    count(academic.semesters, 'semester of marks and grades', 'semesters of marks and grades'),
    count(assignments, 'assignment'),
    count(exams, 'exam'),
    'Your settings, goals and grading setup',
    'Your Google AI key and AI connection',
    'All scheduled reminders',
  ].filter((line) => line !== null);
}
