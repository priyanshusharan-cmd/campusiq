import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const { planClassReminders } = createLoader()('src/utils/reminderPlan.ts');
const subjects = [{ id: 'net', name: 'Networks' }];
const weekly = (dayOfWeek, startTime = '09:00') => ({ id: `w${dayOfWeek}`, subjectId: 'net', dayOfWeek, startTime, endTime: '10:00', room: '201', type: 'lecture' });
const now = new Date(2026, 11, 22, 8, 0);
const plan = (entries, options) => planClassReminders({ entries, subjects, events: {}, attendance: [], minutesBefore: 15, now, ...options });
const times = (reminders) => reminders.map(({ at }) => at.getTime());
const at = (month, day, hour, minute) => new Date(2026, month - 1, day, hour, minute).getTime();

test('a weekly class is reminded about on each of its dates, soonest first', () => {
  assert.deepEqual(times(plan([weekly(6), weekly(1)])).slice(0, 4), [at(12, 22, 8, 45), at(12, 27, 8, 45), at(12, 29, 8, 45), at(12, 34, 8, 45)]);
});

test('a class just after midnight is reminded about the evening before', () => {
  assert.equal(times(plan([weekly(0, '00:10')]))[0], at(12, 27, 23, 55));
});

test('an extra class is reminded about once, and not after it has passed', () => {
  const extra = { ...weekly(2), id: 'extra', date: '2026-12-23' };
  assert.deepEqual(times(plan([extra])), [at(12, 23, 8, 45)]);
  assert.equal(plan([{ ...extra, date: '2026-12-21' }]).length, 0);
});

test('nothing is planned outside the semester, or for subjects of another semester', () => {
  assert.equal(plan([weekly(1)], { semester: { semesterEndDate: '2026-12-01' } }).length, 0);
  assert.deepEqual(times(plan([weekly(1)], { semester: { semesterEndDate: '2026-12-22' } })), [at(12, 22, 8, 45)]);
  assert.equal(times(plan([weekly(1)], { semester: { semesterStartDate: '2027-01-04' } }))[0], at(12, 36, 8, 45));
  assert.equal(plan([weekly(1)], { subjects: [] }).length, 0);
});

test('holidays, cancelled classes and classes to skip get no reminder', () => {
  const mark = (status) => ({ timetableEntryId: 'w1', subjectId: 'net', date: '2026-12-22', status });
  const next = at(12, 29, 8, 45);
  assert.equal(times(plan([weekly(1)], { events: { '2026-12-22': 'holiday' } }))[0], next);
  assert.equal(times(plan([weekly(1)], { attendance: [mark('cancelled')] }))[0], next);
  assert.equal(times(plan([weekly(1)], { attendance: [mark('absent')] }))[0], next);
  assert.equal(times(plan([weekly(1)], { attendance: [mark('present')] }))[0], at(12, 22, 8, 45));
});

test('a full timetable stays within what an iPhone can keep', () => {
  const entries = [0, 1, 2, 3, 4, 5].flatMap((day) => ['09:00', '10:00', '11:00', '12:00'].map((time) => ({ ...weekly(day, time), id: `${day} ${time}` })));
  assert.equal(plan(entries).length, 60);
});

function createNotifications(settings) {
  const calls = [];
  const load = createLoader({
    'react-native': { Platform: { OS: 'ios' } },
    'expo-notifications': {
      setNotificationHandler() {},
      SchedulableTriggerInputTypes: { DATE: 'date' },
      cancelAllScheduledNotificationsAsync: async () => { calls.length = 0; },
      scheduleNotificationAsync: async ({ content, trigger }) => { calls.push({ title: content.title, trigger }); },
    },
    '@/stores/useSettingsStore': { useSettingsStore: { getState: () => settings } },
    '@/stores/useProfileStore': { useProfileStore: { getState: () => ({ profile: null }) } },
    '@/stores/useSubjectStore': { getActiveSubjects: () => subjects },
    '@/stores/useAttendanceStore': { useAttendanceStore: { getState: () => ({ records: [] }) } },
    '@/stores/useTimetableStore': { useTimetableStore: { getState: () => ({ entries: [weekly(6)], events: {} }) } },
  });
  return { calls, ...load('src/utils/notifications.ts') };
}

test('many timetable changes in a row leave each reminder scheduled once', async () => {
  const app = createNotifications({ classReminders: true, reminderMinutesBefore: 15 });
  await Promise.all(Array.from({ length: 20 }, () => app.scheduleClassReminders()));
  const dates = app.calls.map(({ trigger }) => trigger.date.getTime());
  // Eight weeks ahead, or seven when today's class is already over.
  assert.ok(dates.length === 7 || dates.length === 8, `${dates.length} reminders`);
  assert.equal(new Set(dates).size, dates.length);
});

test('turning class reminders off clears whatever was planned', async () => {
  const app = createNotifications({ classReminders: false, reminderMinutesBefore: 15 });
  app.calls.push({ title: 'Your week in CampusIQ' });
  await app.scheduleClassReminders();
  assert.deepEqual(app.calls, []);
});
