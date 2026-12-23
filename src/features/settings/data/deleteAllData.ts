import { useChatStore } from '@/features/ai/chats/chatStore';
import { removeAvatar } from '@/features/profile/avatar/avatar';
import { removeAllApiKeys } from '@/platform/aiKeys';
import { useAcademicStore, useAssignmentStore, useAttendanceStore, useExamStore, useProfileStore, useSettingsStore, useSubjectStore, useTimetableStore } from '@/stores';
import { DEFAULT_GRADE_SCHEME } from '@/types';
import { cancelAllReminders } from '@/utils/notifications';
import { removeCopies } from './automaticBackup';

const persistedStores = [useAcademicStore, useAttendanceStore, useTimetableStore, useAssignmentStore, useExamStore, useSubjectStore, useProfileStore, useSettingsStore, useChatStore];

/** Returns the app to how it was on first launch. Resolves with what could not be removed. */
export async function deleteAllData(): Promise<string[]> {
  if (useProfileStore.getState().profile?.avatarUri) removeAvatar();
  useAcademicStore.setState({ semesters: [], gradeEntries: [], gradeScheme: DEFAULT_GRADE_SCHEME });
  useAttendanceStore.setState({ records: [] });
  useTimetableStore.setState({ entries: [], events: {} });
  useAssignmentStore.setState({ assignments: [] });
  useExamStore.setState({ exams: [] });
  useSubjectStore.setState({ subjects: [] });
  useProfileStore.setState({ profile: null });
  useSettingsStore.getState().resetSettings();
  useChatStore.setState({ chats: [] });
  persistedStores.forEach((store) => store.persist.clearStorage());

  const [key, reminders, copies] = await Promise.allSettled([removeAllApiKeys(), cancelAllReminders(), removeCopies()]);
  return [key.status === 'rejected' ? 'your AI keys' : null, reminders.status === 'rejected' ? 'scheduled reminders' : null, copies.status === 'rejected' ? 'the automatic backups' : null].filter((item) => item !== null);
}
