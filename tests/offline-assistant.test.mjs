import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const memoryStorage = { zustandStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } };

function createApp() {
  const load = createLoader({ './storage': memoryStorage, '@/theme': { colorFromString: () => '#2050E0' } });
  const store = (name) => load(`src/stores/${name}.ts`)[name];
  return { load, store };
}

test('the assistant sees the same attendance as the app, and none for older semesters', () => {
  const { load, store } = createApp();
  store('useProfileStore').getState().setProfile({ name: 'Asha', currentSemester: 3 });
  store('useSettingsStore').setState({ attendanceTarget: 85 });
  const now = store('useSubjectStore').getState().addSubject({ name: 'Networks', semesterId: '3' });
  store('useSubjectStore').getState().addSubject({ name: 'Physics', semesterId: '1' });
  store('useAttendanceStore').setState({ records: ['present', 'present', 'present', 'absent'].map((status, index) => ({ id: `r${index}`, subjectId: now.id, date: `2026-01-0${index + 1}`, status, markedAt: new Date() })) });

  const { subjects } = load('src/features/ai/services/contextBuilder.ts').buildAcademicContext();
  assert.deepEqual({ ...subjects[0].attendance }, { present: 3, absent: 1, totalClasses: 4, percentage: 75, target: 85, canStillSkip: 0, mustAttendInARow: 3 });
  assert.equal(subjects[1].attendance, null);
});

test('the offline schedule keeps to the semester, holidays and 12-hour times', async () => {
  const { load, store } = createApp();
  const { getDayOfWeek, toDateString } = load('src/lib/schedule.ts');
  const today = toDateString(new Date());
  store('useProfileStore').getState().setProfile({ name: 'Asha', currentSemester: 3 });
  const subject = store('useSubjectStore').getState().addSubject({ name: 'Networks', semesterId: '3' });
  store('useTimetableStore').getState().addEntry({ subjectId: subject.id, dayOfWeek: getDayOfWeek(today), startTime: '14:00', endTime: '15:00', room: 'Lab 2' });
  const { askLocalAssistant } = load('src/features/ai/services/localAssistant.ts');

  assert.match((await askLocalAssistant('What classes do I have today?')).reply, /2:00 PM to 3:00 PM: Networks, Lab 2/);
  store('useTimetableStore').getState().setEvent(today, 'holiday');
  assert.match((await askLocalAssistant('What classes do I have today?')).reply, /No classes are scheduled/);
});
