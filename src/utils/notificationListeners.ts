import { useProfileStore, useSettingsStore, useSubjectStore, useTimetableStore } from '@/stores';
import { scheduleClassReminders } from './notifications';

/** Keeps the reminders in step with the timetable, the subjects and the semester, from launch on. */
export function setupNotificationListeners(): () => void {
  const update = () => {
    if (useSettingsStore.getState().classReminders) scheduleClassReminders();
  };
  const unsubscribe = [
    useTimetableStore.subscribe((state, previous) => state.entries !== previous.entries && update()),
    useSubjectStore.subscribe((state, previous) => state.subjects !== previous.subjects && update()),
    // The profile holds the semester and its dates.
    useProfileStore.subscribe((state, previous) => state.profile !== previous.profile && update()),
  ];
  update();
  return () => unsubscribe.forEach((stop) => stop());
}
