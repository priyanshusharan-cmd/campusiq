import { Linking } from 'react-native';
import { useSettingsStore } from '@/stores';
import { confirmAction } from '@/utils/confirm';
import { requestNotificationPermissions, scheduleClassReminders } from '@/utils/notifications';

async function ensurePermission(): Promise<boolean> {
  if (await requestNotificationPermissions()) return true;
  const openSettings = await confirmAction({
    title: 'Allow notifications first',
    message: "CampusIQ can't remind you until you allow notifications in your phone's settings.",
    confirmLabel: 'Open settings',
  });
  if (openSettings) await Linking.openSettings();
  return false;
}

/** Changes a reminder setting and keeps the phone's scheduled notifications in line with it. */
export function useReminderSettings() {
  const classReminders = useSettingsStore((s) => s.classReminders);
  const weeklyDigest = useSettingsStore((s) => s.weeklyDigest);
  const minutesBefore = useSettingsStore((s) => s.reminderMinutesBefore);
  const toggleClassReminders = useSettingsStore((s) => s.toggleClassReminders);
  const toggleWeeklyDigest = useSettingsStore((s) => s.toggleWeeklyDigest);
  const setReminderMinutes = useSettingsStore((s) => s.setReminderMinutes);

  const change = async (turnsOn: boolean, toggle: () => void) => {
    if (turnsOn && !(await ensurePermission())) return;
    toggle();
    await scheduleClassReminders();
  };

  return {
    classReminders,
    weeklyDigest,
    minutesBefore,
    setClassReminders: (on: boolean) => void change(on, toggleClassReminders),
    setWeeklyDigest: (on: boolean) => void change(on, toggleWeeklyDigest),
    setMinutesBefore: (minutes: number) => {
      setReminderMinutes(minutes);
      void scheduleClassReminders();
    },
  };
}
