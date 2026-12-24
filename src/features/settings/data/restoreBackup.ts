import { useChatStore } from '@/features/ai/chats/chatStore';
import { restoreAvatar } from '@/features/profile/avatar/avatar';
import { formatDate } from '@/lib/dateUtils';
import { countOf, joinWithAnd } from '@/lib/subjectData';
import { pickTextFile } from '@/platform/pickTextFile';
import { useAcademicStore, useAssignmentStore, useAttendanceStore, useExamStore, useProfileStore, useSettingsStore, useSubjectStore, useTimetableStore } from '@/stores';
import { confirmAction } from '@/utils/confirm';
import { parseBackup, type Backup } from './backupFile';
import { getSavedData, hasRecords, type SavedData } from './savedData';

export type RestoreResult = { status: 'cancelled' } | { status: 'failed'; message: string } | { status: 'done'; undo: () => void };

type Records = Omit<SavedData, 'settings'>;

function replaceRecords({ profile, subjects, timetable, events, attendance, assignments, exams, academic, chats }: Records) {
  useProfileStore.setState({ profile });
  useSubjectStore.setState({ subjects });
  useTimetableStore.setState({ entries: timetable, events });
  useAttendanceStore.setState({ records: attendance });
  useAssignmentStore.setState({ assignments });
  useExamStore.setState({ exams });
  useAcademicStore.setState(academic);
  useChatStore.setState({ chats });
}

/** Reads the settings like those of an earlier version. What asks this device for permission stays as it is here. */
function restoreSettings(saved: Backup['settings']) {
  const { appLockEnabled, classReminders, weeklyDigest, webLayout } = useSettingsStore.getState();
  const { migrate } = useSettingsStore.persist.getOptions();
  const settings = migrate?.(saved, 0) as Partial<SavedData['settings']> | undefined;
  useSettingsStore.setState({ ...settings, appLockEnabled, classReminders, weeklyDigest, webLayout, onboardingCompleted: true });
}

/** Such as "11 subjects, 18 classes and 40 attendance marks". */
export const describeRecords = ({ subjects, timetable, attendance }: Pick<Records, 'subjects' | 'timetable' | 'attendance'>) =>
  joinWithAnd([countOf(subjects.length, 'subject'), countOf(timetable.length, 'class', 'classes'), countOf(attendance.length, 'attendance mark')]);

function confirmRestore(backup: Backup, current: SavedData): Promise<boolean> {
  const from = backup.exportedOn ? `The backup from ${formatDate(backup.exportedOn).replace(/^(Today|Yesterday)$/, (day) => day.toLowerCase())}` : 'The backup';
  const hasData = hasRecords(current);
  return confirmAction({
    title: hasData ? 'Replace everything with this backup?' : 'Restore this backup?',
    message: `${from} has ${describeRecords(backup)}.${hasData ? ` It replaces what you have now: ${describeRecords(current)}.` : ''} AI keys aren't part of a backup, and reminders stay as they are on this device.`,
    confirmLabel: hasData ? 'Replace' : 'Restore',
    destructive: hasData,
  });
}

/** Lets the student pick a file, checks all of it and asks before it replaces anything. */
export async function restoreFile(): Promise<RestoreResult> {
  let text: string | null;
  try {
    text = await pickTextFile();
  } catch {
    return { status: 'failed', message: "The file couldn't be opened. Nothing was changed. Try choosing it again." };
  }
  if (text === null) return { status: 'cancelled' };
  const result = parseBackup(text);
  if (!result.ok) return { status: 'failed', message: `This file can't be restored. ${result.problem} Nothing was changed.` };
  return restoreBackup(result.backup);
}

/** Asks before it replaces anything. */
export async function restoreBackup(backup: Backup): Promise<RestoreResult> {
  const before = getSavedData();
  if (!(await confirmRestore(backup, before))) return { status: 'cancelled' };
  const undo = () => {
    replaceRecords(before);
    useSettingsStore.setState(before.settings);
  };
  try {
    replaceRecords(backup);
    restoreSettings(backup.settings);
  } catch {
    undo();
    return { status: 'failed', message: "The backup couldn't be restored. Everything is as it was." };
  }
  // The photo is a file of its own, which a backup from another device does not have.
  void restoreAvatar();
  return { status: 'done', undo };
}
