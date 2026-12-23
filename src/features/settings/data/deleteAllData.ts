import { removeAvatar } from '@/features/profile/avatar/avatar';
import { setGoogleApiKey } from '@/platform/googleApiKey';
import { useAcademicStore, useAssignmentStore, useAttendanceStore, useExamStore, useProfileStore, useSettingsStore, useSubjectStore, useTimetableStore } from '@/stores';
import { DEFAULT_GRADE_SCHEME } from '@/types';
import { cancelAllReminders } from '@/utils/notifications';

const persistedStores = [useAcademicStore, useAttendanceStore, useTimetableStore, useAssignmentStore, useExamStore, useSubjectStore, useProfileStore, useSettingsStore];

/** Returns the app to how it was on first launch. */
export async function deleteAllData(): Promise<void> {
  if (useProfileStore.getState().profile?.avatarUri) removeAvatar();
  useAcademicStore.setState({ semesters: [], gradeEntries: [], gradeScheme: DEFAULT_GRADE_SCHEME });
  useAttendanceStore.setState({ records: [] });
  useTimetableStore.setState({ entries: [], events: {} });
  useAssignmentStore.setState({ assignments: [] });
  useExamStore.setState({ exams: [] });
  useSubjectStore.setState({ subjects: [] });
  useProfileStore.setState({ profile: null });
  useSettingsStore.getState().resetSettings();
  persistedStores.forEach((store) => store.persist.clearStorage());

  await Promise.all([setGoogleApiKey(''), cancelAllReminders()]);
}
