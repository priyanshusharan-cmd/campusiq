import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const { planClassReminders } = createLoader()('src/utils/reminderPlan.ts');
const subjects = [{ id: 'net', name: 'Networks' }];
const weekly = (dayOfWeek, startTime = '09:00') => ({ id: `w${dayOfWeek}`, subjectId: 'net', dayOfWeek, startTime, endTime: '10:00', room: '201', type: 'lecture' });
const now = new Date(2026, 11, 22, 8, 0);
const plan = (entries, options) => planClassReminders({ entries, subjects, minutesBefore: 15, now, ...options });

test('every weekday gets a weekly reminder, Sunday included', () => {
  const reminders = plan([0, 1, 2, 3, 4, 5, 6].map((day) => weekly(day)));
  assert.deepEqual(reminders.map(({ when }) => when.day), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual({ ...reminders[6].when }, { kind: 'weekly', day: 6, hour: 8, minute: 45 });
});

test('a class just after midnight is reminded about the evening before', () => {
  assert.deepEqual({ ...plan([weekly(0, '00:10')])[0].when }, { kind: 'weekly', day: 6, hour: 23, minute: 55 });
});

test('an extra class is reminded about once, and not after it has passed', () => {
  const extra = { ...weekly(2), id: 'extra', date: '2026-12-23' };
  const [reminder] = plan([extra]);
  assert.equal(reminder.when.kind, 'once');
  assert.equal(reminder.when.at.getTime(), new Date(2026, 11, 23, 8, 45).getTime());
  assert.equal(plan([{ ...extra, date: '2026-12-21' }]).length, 0);
});

test('nothing is planned after the semester, or for subjects of another semester', () => {
  assert.equal(plan([weekly(0)], { semester: { semesterEndDate: '2026-12-01' } }).length, 0);
  assert.equal(plan([weekly(0)], { semester: { semesterEndDate: '2026-12-22' } }).length, 1);
  assert.equal(plan([weekly(0)], { subjects: [] }).length, 0);
});

function createNotifications(settings) {
  const calls = [];
  const load = createLoader({
    'react-native': { Platform: { OS: 'ios' } },
    'expo-notifications': {
      setNotificationHandler() {},
      SchedulableTriggerInputTypes: { WEEKLY: 'weekly', DATE: 'date' },
      cancelAllScheduledNotificationsAsync: async () => { calls.length = 0; },
      scheduleNotificationAsync: async ({ content, trigger }) => { calls.push({ title: content.title, trigger }); },
    },
    '@/stores/useSettingsStore': { useSettingsStore: { getState: () => settings } },
    '@/stores/useProfileStore': { useProfileStore: { getState: () => ({ profile: null }) } },
    '@/stores/useSubjectStore': { getActiveSubjects: () => subjects },
    '@/stores/useTimetableStore': { useTimetableStore: { getState: () => ({ entries: [weekly(6)] }) } },
  });
  return { calls, ...load('src/utils/notifications.ts') };
}

test('many timetable changes in a row leave each reminder scheduled once', async () => {
  const app = createNotifications({ classReminders: true, weeklyDigest: true, reminderMinutesBefore: 15 });
  await Promise.all(Array.from({ length: 20 }, () => app.scheduleClassReminders()));
  assert.equal(app.calls.length, 2);
  // Expo counts weekdays from Sunday = 1.
  assert.equal(app.calls[1].trigger.weekday, 1);
});

test('turning class reminders off keeps the weekly digest', async () => {
  const app = createNotifications({ classReminders: false, weeklyDigest: true, reminderMinutesBefore: 15 });
  await app.scheduleClassReminders();
  assert.deepEqual(app.calls.map(({ title }) => title), ['Your week in CampusIQ']);
});
