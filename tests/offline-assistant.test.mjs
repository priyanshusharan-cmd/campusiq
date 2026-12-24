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

test('the assistant gets the next days ready to use', () => {
  const { load, store } = createApp();
  store('useProfileStore').getState().setProfile({ name: 'Asha', currentSemester: 3 });
  const { id: subjectId } = store('useSubjectStore').getState().addSubject({ name: 'Networks', semesterId: '3', faculty: 'Prof. Rao' });
  const lecture = { subjectId, startTime: '09:00', endTime: '10:00', room: '405', type: 'lecture' };
  store('useTimetableStore').setState({ entries: [{ ...lecture, id: 'a', dayOfWeek: 0 }, { ...lecture, id: 'b', dayOfWeek: 0, startTime: '14:55', endTime: '16:45', type: 'lab' }, { ...lecture, id: 'c', dayOfWeek: 1 }], events: { '2026-10-06': 'holiday' } });

  const context = JSON.parse(JSON.stringify(load('src/features/ai/services/contextBuilder.ts').buildAcademicContext(new Date(2026, 9, 5, 11, 0))));
  assert.equal(context.now, 'Monday 2026-10-05 11:00');
  assert.deepEqual(context.timetable.today.classes, ['09:00-10:00 Networks, room 405', '14:55-16:45 Networks lab, room 405']);
  assert.deepEqual(context.timetable.today.stillToCome, ['14:55-16:45 Networks lab, room 405']);
  assert.deepEqual([context.timetable.tomorrow.event, context.timetable.tomorrow.classes], ['holiday', []]);
  assert.equal(context.subjects[0].teacher, 'Prof. Rao');
});

/** Thursday 24 December 2026, 11:30, with two weeks of classes behind it. */
const NOW = new Date(2026, 11, 24, 11, 30);

function createCollege() {
  const { load, store } = createApp();
  store('useProfileStore').getState().setProfile({ name: 'Asha', currentSemester: 5, semesterStartDate: '2026-12-07', semesterEndDate: '2027-01-15' });
  store('useSettingsStore').setState({ attendanceTarget: 75, collegeStartTime: '09:00', collegeEndTime: '17:00' });
  const add = (name, details = {}) => store('useSubjectStore').getState().addSubject({ name, semesterId: '5', credits: 4, ...details }).id;
  const ids = { cn: add('Computer Networks', { faculty: 'Prof. Ramya' }), ai: add('Artificial Intelligence'), dbl: add('Database Lab', { credits: 1 }), db: add('Database Systems', { credits: 3 }) };
  const entry = (id, subject, dayOfWeek, startTime, endTime, details = {}) => ({ id, subjectId: ids[subject], dayOfWeek, startTime, endTime, room: '403', type: 'lecture', ...details });
  store('useTimetableStore').setState({
    entries: [entry('cn-tue', 'cn', 1, '09:00', '10:00'), entry('cn-thu', 'cn', 3, '12:00', '13:00'), entry('ai-thu', 'ai', 3, '11:00', '12:00'), entry('cn-fri', 'cn', 4, '10:00', '11:00'), entry('ai-lab', 'ai', 4, '14:00', '16:00', { type: 'lab', room: 'Lab 2' })],
    events: { '2027-01-01': 'holiday' },
  });
  // Networks took place on 8, 10, 11, 15, 17, 18 and 22 December.
  store('useAttendanceStore').setState({ records: ['2026-12-08', '2026-12-15'].map((date, index) => ({ id: `r${index}`, subjectId: ids.cn, date, timetableEntryId: 'cn-tue', status: 'absent', markedAt: NOW })) });
  const { askOffline } = load('src/features/ai/offline/askOffline.ts');
  const { prepareOffline } = load('src/features/ai/offline/prepareOffline.ts');
  return { load, store, ids, ask: (question, ...earlier) => askOffline(question, earlier, NOW).reply, askOffline, prepare: (request) => prepareOffline(request, NOW) };
}

test('without AI, questions about classes are answered for the right day', () => {
  const { ask } = createCollege();
  assert.match(ask('What classes do I have tomorrow?'), /2 classes tomorrow:\n\n- 10:00 – 11:00 AM: \*\*Computer Networks\*\*, 403\n- 2:00 – 4:00 PM: \*\*Artificial Intelligence\*\*, Lab 2$/);
  assert.match(ask("what's next"), /\*\*Artificial Intelligence\*\* is on until 12:00 PM, 403\. Then \*\*Computer Networks\*\* today at 12:00 PM, in 30.minutes/);
  assert.match(ask('When is my next lab?'), /Artificial Intelligence\*\* lab tomorrow at 2:00 PM/);
  assert.match(ask('do i have college on 1 jan'), /Fri 1 Jan is a holiday/);
  assert.match(ask('classes on sunday'), /You have no classes on Sunday 27 December/);
  assert.match(ask('schedule for 20 january'), /Your semester ends on Fri 15 Jan/);
  assert.match(ask('last class tomorrow'), /last class tomorrow is \*\*Artificial Intelligence\*\*, 2:00 – 4:00 PM/);
  assert.match(ask('Am I free on Friday afternoon?'), /12:00 – 2:00 PM, 2.h\n- 4:00 – 5:00 PM/);
  assert.match(ask('am i free at 3 pm tomorrow'), /^No, you have \*\*Artificial Intelligence\*\*/);
  assert.match(ask('am i free at 1 tomorrow'), /^Yes, you have no class tomorrow at 1:00 PM/);
});

test('without AI, attendance questions use the numbers of the app', () => {
  const { ask } = createCollege();
  assert.match(ask('How many CN classes can I skip?'), /is at 71%, 5 of 7 classes: Attend the Next Class/);
  assert.match(ask('Which subject is worst?'), /One subject is below target:\n\n- \*\*Computer Networks:\*\* 71%/);
  assert.match(ask('which subjects are below 70%'), /Nothing is below 70%/);
  assert.match(ask('If I miss 3 CN classes, what happens?'), /from 71% to 50%, below your 75% target\. You would then have to attend the next 10/);
  assert.match(ask('if i attend the next 3 cn classes'), /from 71% to 80%, which meets your 75% target/);
  assert.match(ask('how many cn classes for 80%?'), /attend the next 3 classes, now at 71%/);
  assert.match(ask('Can I skip tomorrow?'), /^Not all of them\. Go to \*\*Computer Networks\*\* tomorrow\./);
  assert.match(ask('what is my target'), /target is 75%/);
  assert.match(ask('did i miss cn on 15 dec'), /9:00 AM \*\*Computer Networks\*\*: Missed/);
  assert.match(ask('how many cn classes have i missed'), /2 Missed, last on Tue 15 Dec/);
});

test('without AI, an SGPA is not mistaken for a CGPA, and grades are looked up by letter', () => {
  const { ask } = createCollege();
  assert.match(ask('What do I need for an 8.5 SGPA?'), /^For an SGPA of 8\.5, score at least:/);
  assert.match(ask('Can I reach a 9 CGPA?'), /CGPA of 9 you need an SGPA of 9\.00/);
  assert.match(ask('what sgpa do i need for 8 cgpa'), /CGPA of 8 you need an SGPA/);
  assert.match(ask('What do I need for an A in AI?'), /^For an A in \*\*Artificial Intelligence\*\*: 80 of 100/);
  assert.match(ask('what do i need to pass'), /^To pass you need:/);
  assert.match(ask('how many credits do I have'), /You have 12 credits/);
});

test('without AI, spelling mistakes and short names are forgiven', () => {
  const { ask } = createCollege();
  assert.match(ask('attendence in computer netwroks'), /Computer Networks\*\* is at 71%/);
  assert.match(ask('shedule tommorow'), /2 classes tomorrow/);
  assert.match(ask('who teaches networks'), /taught by Prof\. Ramya/);
  assert.match(ask('when is database lab'), /of Database Lab is planned/);
  assert.match(ask('can i bunk today'), /^Not all of them|^Better not|^Yes/);
});

test('without AI, a follow-up keeps what the question before was about', () => {
  const { ask } = createCollege();
  assert.match(ask('and on friday?', 'What classes do I have today?'), /classes tomorrow/);
  assert.match(ask('what about AI?', 'How is my CN attendance?'), /Artificial Intelligence\*\* is at 100%/);
  assert.match(ask('can I skip it?', 'Who teaches CN?'), /Computer Networks\*\* is at 71%/);
  assert.match(ask('and for S?', 'What do I need for an A in AI?'), /^For an S in \*\*Artificial Intelligence\*\*/);
  assert.match(ask('what about 5', 'If I miss 2 CN classes'), /If you miss 5 classes of \*\*Computer Networks/);
});

test('without AI, open questions are passed on instead of answered wrongly', () => {
  const { askOffline } = createCollege();
  for (const question of ['write me an essay on networks', 'explain OSI model in CN', 'what is an operating system', 'who is the prime minister']) {
    assert.equal(askOffline(question, [], NOW).isUnderstood, false, question);
  }
  assert.equal(askOffline('hello', [], NOW).isUnderstood, true);
});

test('without AI, marks and holidays are prepared and saved like any other change', () => {
  const { load, store, ids, prepare } = createCollege();
  const { applyAcademicActions } = load('src/features/ai/services/applyAcademicActions.ts');
  const rows = ({ attendance }) => attendance.map(({ subject, date, start, status }) => `${subject} ${date} ${start} ${status}`);
  assert.deepEqual(rows(prepare('I missed CN today')), ['Computer Networks 2026-12-24 12:00 absent']);
  assert.deepEqual(rows(prepare('Mark all classes on Thursday as attended')), ['Artificial Intelligence 2026-12-24 11:00 present', 'Computer Networks 2026-12-24 12:00 present']);
  assert.deepEqual(rows(prepare('cancel cn on friday')), ['Computer Networks 2026-12-25 10:00 cancelled']);
  assert.deepEqual(rows(prepare('mark me present tomorrow')), []);
  assert.match(prepare('add physics').message, /Without AI I can mark attendance and holidays/);

  applyAcademicActions(prepare('I missed CN on Tuesday'), 5, false);
  const saved = store('useAttendanceStore').getState().records.find(({ date }) => date === '2026-12-22');
  assert.deepEqual([saved.subjectId, saved.timetableEntryId, saved.status], [ids.cn, 'cn-tue', 'absent']);
  applyAcademicActions(prepare('remove the mark of CN on tuesday'), 5, false);
  assert.equal(store('useAttendanceStore').getState().records.some(({ date }) => date === '2026-12-22'), false);
  applyAcademicActions(prepare('Friday is a holiday'), 5, false);
  assert.equal(store('useTimetableStore').getState().events['2026-12-25'], 'holiday');
  applyAcademicActions(prepare('remove the holiday on 25 dec'), 5, false);
  assert.equal(store('useTimetableStore').getState().events['2026-12-25'], undefined);
});
