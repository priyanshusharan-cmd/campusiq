import { useChatStore } from '@/features/ai/chats/chatStore';
import { HAS_BACKUP_FOLDER } from '@/platform/backupFolder';
import { useAcademicStore, useAssignmentStore, useAttendanceStore, useExamStore, useProfileStore, useSettingsStore, useSubjectStore, useTimetableStore } from '@/stores';

/** Everything CampusIQ has saved, except the AI keys, which never leave their own storage. */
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
    chats: useChatStore.getState().chats,
  };
}

export type SavedData = ReturnType<typeof getSavedData>;

/** False for an app that was only opened or set up. */
export const hasRecords = ({ subjects, timetable, attendance, academic }: SavedData) => subjects.length + timetable.length + attendance.length + academic.semesters.length > 0;

/** Everything as one readable file. */
export const toBackupText = (data: SavedData, now = new Date()) => JSON.stringify({ exportedAt: now.toISOString(), ...data }, null, 2);

const count = (items: readonly unknown[], one: string, many = `${one}s`) => (items.length === 0 ? null : `${items.length} ${items.length === 1 ? one : many}`);

/** What deleting everything removes, item by item. */
export function describeSavedData({ profile, subjects, timetable, events, attendance, assignments, exams, academic, chats }: SavedData): string[] {
  return [
    profile ? (profile.avatarUri ? 'Your profile and photo' : 'Your profile') : null,
    count(subjects, 'subject'),
    count(timetable, 'class', 'classes'),
    count(attendance, 'attendance mark'),
    count(Object.keys(events), 'holiday'),
    count(academic.semesters, 'semester of marks and grades', 'semesters of marks and grades'),
    count(assignments, 'assignment'),
    count(exams, 'exam'),
    count(chats, 'chat with the assistant', 'chats with the assistant'),
    'Your settings, goals and grading setup',
    HAS_BACKUP_FOLDER ? 'The automatic backups' : null,
    'Your AI keys and AI connection',
    'All scheduled reminders',
  ].filter((line) => line !== null);
}
