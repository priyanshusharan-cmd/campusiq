import { Linking } from 'react-native';
import { useSettingsStore } from '@/stores';
import { confirmAction } from '@/utils/confirm';
import { requestNotificationPermissions, scheduleClassReminders } from '@/utils/notifications';

async function ensurePermission(): Promise<boolean> {
  if (await requestNotificationPermissions()) return true;
  const openSettings = await confirmAction({
    title: 'Allow Notifications First',
    message: "CampusIQ can't remind you until you allow notifications in your phone's settings.",
    confirmLabel: 'Open Settings',
  });
  if (openSettings) await Linking.openSettings();
  return false;
}

/** Changes a reminder setting and keeps the phone's scheduled notifications in line with it. */
export function useReminderSettings() {
  const classReminders = useSettingsStore((s) => s.classReminders);
  const minutesBefore = useSettingsStore((s) => s.reminderMinutesBefore);
  const toggleClassReminders = useSettingsStore((s) => s.toggleClassReminders);
  const setReminderMinutes = useSettingsStore((s) => s.setReminderMinutes);

  const setClassReminders = async (on: boolean) => {
    if (on && !(await ensurePermission())) return;
    toggleClassReminders();
    await scheduleClassReminders();
  };

  return {
    classReminders,
    minutesBefore,
    setClassReminders: (on: boolean) => void setClassReminders(on),
    setMinutesBefore: (minutes: number) => {
      setReminderMinutes(minutes);
      void scheduleClassReminders();
    },
  };
}
