import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { useProfileStore } from '@/stores/useProfileStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getActiveSubjects } from '@/stores/useSubjectStore';
import { useTimetableStore } from '@/stores/useTimetableStore';
import { lightColors } from '@/theme/colors';
import { planClassReminders, type ClassReminder } from './reminderPlan';

const CLASS_CHANNEL = 'classes';
const DIGEST_CHANNEL = 'digest';

/** Expo counts weekdays from Sunday = 1. */
const EXPO_SUNDAY = 1;
const toExpoWeekday = (mondayBasedDay: number) => ((mondayBasedDay + 1) % 7) + 1;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

/** Asks for permission when needed. False means the student has to allow notifications in the phone's settings. */
export async function requestNotificationPermissions(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  const { granted } = current.granted ? current : await Notifications.requestPermissionsAsync();
  if (!granted) return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CLASS_CHANNEL, {
      name: 'Class reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: lightColors.primary,
    });
    await Notifications.setNotificationChannelAsync(DIGEST_CHANNEL, {
      name: 'Weekly digest',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: lightColors.primary,
    });
  }
  return true;
}

export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

function scheduleReminder({ entryId, subjectName, type, room, when }: ClassReminder, minutesBefore: number) {
  const trigger: Notifications.NotificationTriggerInput =
    when.kind === 'weekly'
      ? { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, channelId: CLASS_CHANNEL, weekday: toExpoWeekday(when.day), hour: when.hour, minute: when.minute }
      : { type: Notifications.SchedulableTriggerInputTypes.DATE, channelId: CLASS_CHANNEL, date: when.at };
  return Notifications.scheduleNotificationAsync({
    content: {
      title: `${subjectName} in ${minutesBefore} minutes`,
      body: `Your ${type === 'lab' ? 'lab' : 'class'} is about to start${room ? ` in ${room}` : ''}.`,
      data: { entryId },
    },
    trigger,
  });
}

function scheduleWeeklyDigest() {
  return Notifications.scheduleNotificationAsync({
    content: { title: 'Your week in CampusIQ', body: 'See your attendance and what is coming up next week.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, channelId: DIGEST_CHANNEL, weekday: EXPO_SUNDAY, hour: 18, minute: 0 },
  });
}

async function rebuildReminders(): Promise<void> {
  await cancelAllReminders();
  const { classReminders, weeklyDigest, reminderMinutesBefore } = useSettingsStore.getState();
  if (weeklyDigest) await scheduleWeeklyDigest();
  if (!classReminders) return;
  const reminders = planClassReminders({
    entries: useTimetableStore.getState().entries,
    subjects: getActiveSubjects(),
    semester: useProfileStore.getState().profile,
    minutesBefore: reminderMinutesBefore,
    now: new Date(),
  });
  for (const reminder of reminders) await scheduleReminder(reminder, reminderMinutesBefore);
}

let queue: Promise<void> = Promise.resolve();
let latestRequest = 0;

/**
 * Makes the scheduled notifications match the current settings and timetable.
 * An import changes the timetable many times in a row. Runs are queued and only the newest does the work,
 * because two overlapping runs would leave every reminder scheduled twice.
 */
export function scheduleClassReminders(): Promise<void> {
  const request = ++latestRequest;
  queue = queue
    .then(() => (request === latestRequest ? rebuildReminders() : undefined))
    .catch((error: unknown) => console.warn('Could not update reminders', error));
  return queue;
}
