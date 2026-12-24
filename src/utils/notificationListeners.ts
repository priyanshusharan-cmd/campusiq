import { useAttendanceStore, useProfileStore, useSettingsStore, useSubjectStore, useTimetableStore } from '@/stores';
import { scheduleClassReminders } from './notifications';

/** Keeps the reminders in step with the classes that will take place, from launch on. */
export function setupNotificationListeners(): () => void {
  const update = () => {
    if (useSettingsStore.getState().classReminders) scheduleClassReminders();
  };
  const unsubscribe = [
    useTimetableStore.subscribe((state, previous) => (state.entries !== previous.entries || state.events !== previous.events) && update()),
    useAttendanceStore.subscribe((state, previous) => state.records !== previous.records && update()),
    useSubjectStore.subscribe((state, previous) => state.subjects !== previous.subjects && update()),
    // The profile holds the semester and its dates.
    useProfileStore.subscribe((state, previous) => state.profile !== previous.profile && update()),
  ];
  // At launch even when they are off, which clears what an earlier version had planned.
  void scheduleClassReminders();
  return () => unsubscribe.forEach((stop) => stop());
}
