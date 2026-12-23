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

test('the assistant gets the next days, exams and open assignments ready to use', () => {
  const { load, store } = createApp();
  store('useProfileStore').getState().setProfile({ name: 'Asha', currentSemester: 3 });
  const { id: subjectId } = store('useSubjectStore').getState().addSubject({ name: 'Networks', semesterId: '3', faculty: 'Prof. Rao' });
  const lecture = { subjectId, startTime: '09:00', endTime: '10:00', room: '405', type: 'lecture' };
  store('useTimetableStore').setState({ entries: [{ ...lecture, id: 'a', dayOfWeek: 0 }, { ...lecture, id: 'b', dayOfWeek: 0, startTime: '14:55', endTime: '16:45', type: 'lab' }, { ...lecture, id: 'c', dayOfWeek: 1 }], events: { '2026-10-06': 'holiday' } });
  store('useExamStore').setState({ exams: [{ id: 'e', subjectId, date: '2026-10-08', type: 'midsem' }, { id: 'old', subjectId, date: '2026-10-01', type: 'quiz' }] });
  store('useAssignmentStore').setState({ assignments: [{ id: 'x', title: 'Essay', subjectId, dueDate: '2026-10-07', priority: 'high', status: 'pending' }, { id: 'y', title: 'Done', subjectId, dueDate: '2026-10-07', status: 'completed' }] });

  const context = JSON.parse(JSON.stringify(load('src/features/ai/services/contextBuilder.ts').buildAcademicContext(new Date(2026, 9, 5, 11, 0))));
  assert.equal(context.now, 'Monday 2026-10-05 11:00');
  assert.deepEqual(context.timetable.today.classes, ['09:00-10:00 Networks, room 405', '14:55-16:45 Networks lab, room 405']);
  assert.deepEqual(context.timetable.today.stillToCome, ['14:55-16:45 Networks lab, room 405']);
  assert.deepEqual([context.timetable.tomorrow.event, context.timetable.tomorrow.classes], ['holiday', []]);
  assert.deepEqual(context.exams.map(({ subject, daysLeft }) => [subject, daysLeft]), [['Networks', 3]]);
  assert.deepEqual(context.openAssignments.map(({ title, daysLeft }) => [title, daysLeft]), [['Essay', 2]]);
  assert.equal(context.subjects[0].teacher, 'Prof. Rao');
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
