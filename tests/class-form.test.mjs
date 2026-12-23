import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const load = createLoader();
const time = load('src/lib/classTime.ts');
const form = load('src/features/classes/classForm.ts');
const route = load('src/features/classes/classRoute.ts');
const list = load('src/features/classes/classList.ts');
const { planClassChange, changesPastWeeks } = load('src/features/classes/classChange.ts');
const schedule = load('src/lib/schedule.ts');
const { isRealDate } = load('src/lib/routeParams.ts');

// 21 December 2026 is a Monday.
const TODAY = '2026-12-21';
const NEXT_MONDAY = '2026-12-28';
const day = { startTime: '08:00', endTime: '18:00' };
const night = { startTime: '18:00', endTime: '02:00' };

const maths = { id: 'maths', name: 'Mathematics', code: 'MA401', color: '#111111', faculty: 'Prof. Rao' };
const physics = { id: 'physics', name: 'Physics', code: '', color: '#222222', faculty: '' };
const weekly = (id, dayOfWeek, startTime, endTime, extra = {}) => ({ id, subjectId: 'physics', dayOfWeek, startTime, endTime, room: '', type: 'lecture', ...extra });
const once = (id, date, startTime, endTime) => weekly(id, 0, startTime, endTime, { date });
const mark = (timetableEntryId, date, status) => ({ id: `${timetableEntryId}-${date}`, subjectId: 'physics', date, status, timetableEntryId, markedAt: new Date(0) });

const draft = (changes = {}) => ({ repeat: 'weekly', subjectId: 'maths', day: 0, date: TODAY, startTime: '09:00', endTime: '10:00', type: 'lecture', room: '', faculty: '', color: '', ...changes });
const context = (changes = {}) => ({ entries: [], records: [], events: {}, semester: null, collegeHours: day, today: TODAY, getSubjectName: () => 'Physics', ...changes });
const validate = (changes, sources) => form.validateClass(draft(changes), context(sources));

test('a time range names the half of the day once when both ends share it', () => {
  assert.equal(time.formatTimeRange({ startTime: '09:00', endTime: '10:30' }), '9:00 – 10:30 AM');
  assert.equal(time.formatTimeRange({ startTime: '11:00', endTime: '12:00' }), '11:00 AM – 12:00 PM');
});

test('short times drop what the reader can see anyway', () => {
  assert.equal(time.formatShortTimeRange({ startTime: '11:00', endTime: '13:30' }), '11:00 – 1:30');
});

test('moving the start keeps the length of the class', () => {
  assert.deepEqual(time.moveStart({ startTime: '09:00', endTime: '10:30' }, '11:00'), { startTime: '11:00', endTime: '12:30' });
  assert.deepEqual(time.moveStart({ startTime: '', endTime: '' }, '23:30'), { startTime: '23:30', endTime: '00:30' });
  assert.deepEqual(time.moveStart({ startTime: '10:00', endTime: '09:00' }, '11:00'), { startTime: '11:00', endTime: '12:00' });
  assert.deepEqual(time.moveStart({ startTime: '10:00', endTime: '11:00' }, ''), { startTime: '', endTime: '11:00' });
});

test('every missing field is named under that field', () => {
  assert.deepEqual(Object.keys(validate({ subjectId: '', day: undefined, startTime: '', endTime: '' })).sort(), ['day', 'endTime', 'startTime', 'subjectId']);
  assert.deepEqual(Object.keys(validate({ repeat: 'once', date: '' })), ['date']);
  assert.deepEqual(validate(), {});
});

test('a class has to end after it starts and fit the college day', () => {
  assert.match(validate({ endTime: '09:00' }).endTime, /end after/);
  assert.match(validate({ endTime: '08:30' }).endTime, /end after/);
  assert.match(validate({ startTime: '07:00', endTime: '09:00' }).startTime, /8:00 AM – 6:00 PM/);
  assert.match(validate({ startTime: '17:30', endTime: '18:30' }).endTime, /college day/);
  assert.equal(form.isOutsideCollegeHours(draft({ endTime: '19:00' }), day), true);
  assert.equal(form.isOutsideCollegeHours(draft(), day), false);
});

test('a college that runs past midnight can have classes that do too', () => {
  const overnight = { collegeHours: night };
  assert.deepEqual(validate({ startTime: '23:00', endTime: '01:00' }, overnight), {});
  assert.deepEqual(validate({ startTime: '00:30', endTime: '01:30' }, overnight), {});
  assert.match(validate({ startTime: '23:00', endTime: '03:00' }, overnight).endTime, /college day/);
  assert.match(validate({ startTime: '10:00', endTime: '11:00' }, overnight).startTime, /college day/);
  const late = { ...overnight, entries: [weekly('late', 0, '23:00', '01:00')] };
  assert.match(validate({ startTime: '00:30', endTime: '01:30' }, late).overlap, /Overlaps/);
});

test('weekly classes clash only on the same weekday, and may follow each other', () => {
  const entries = [weekly('p', 0, '09:30', '10:30')];
  assert.match(validate({}, { entries }).overlap, /Overlaps with Physics, 9:30 – 10:30 AM/);
  assert.deepEqual(validate({ day: 1 }, { entries }), {});
  assert.deepEqual(validate({ startTime: '10:30', endTime: '11:30' }, { entries }), {});
});

test('a one-off class clashes with that date only, unless the other class is off', () => {
  const entries = [weekly('p', 0, '09:00', '10:00')];
  const extra = { repeat: 'once', date: NEXT_MONDAY };
  assert.match(validate(extra, { entries }).overlap, /cancel that class for the day/);
  assert.deepEqual(validate({ ...extra, date: '2026-12-29' }, { entries }), {});
  assert.deepEqual(validate(extra, { entries, records: [mark('p', NEXT_MONDAY, 'cancelled')] }), {});
  assert.deepEqual(validate(extra, { entries, records: [mark('p', NEXT_MONDAY, 'holiday')] }), {});
  assert.match(validate(extra, { entries, records: [mark('p', TODAY, 'cancelled')] }).overlap, /Overlaps/);
});

test('past one-off classes do not block a weekly class, coming ones do', () => {
  assert.deepEqual(validate({}, { entries: [once('old', '2026-12-14', '09:00', '10:00')] }), {});
  assert.match(validate({}, { entries: [once('next', NEXT_MONDAY, '09:00', '10:00')] }).overlap, /Mon 28 Dec/);
});

test('editing never clashes with itself or its own replacement class', () => {
  const editing = weekly('p', 0, '09:00', '10:00');
  assert.deepEqual(validate({ endTime: '10:30' }, { entries: [editing], editing }), {});
  const sources = { editing, entries: [editing, once('swap', NEXT_MONDAY, '09:00', '10:00')], records: [mark('p', NEXT_MONDAY, 'cancelled')] };
  assert.deepEqual(validate({ endTime: '10:30' }, sources), {});
});

test('a class that already breaks a rule can still change its room', () => {
  const editing = weekly('p', 0, '7:00', '08:00');
  assert.deepEqual(validate({ startTime: '07:00', endTime: '08:00', room: 'Lab 2' }, { editing, entries: [editing, weekly('q', 0, '07:00', '08:00')] }), {});
  assert.ok(validate({ startTime: '07:15', endTime: '08:00' }, { editing }).startTime);
});

test('a one-off class needs a date on which classes show', () => {
  const semester = { semesterStartDate: '2026-12-01', semesterEndDate: '2026-12-25' };
  assert.match(validate({ repeat: 'once', date: NEXT_MONDAY }, { semester }).date, /ends on Fri 25 Dec/);
  assert.match(validate({ repeat: 'once', date: '2026-11-30' }, { semester }).date, /starts on Tue 1 Dec/);
  assert.match(validate({ repeat: 'once' }, { events: { [TODAY]: 'holiday' } }).date, /holiday/);
});

test('saved data keeps one-off classes dated and drops a colour that is just the subject colour', () => {
  const saved = form.toEntryData(draft({ repeat: 'once', date: '2026-12-24', room: ' Lab 2 ', color: '#111111' }), '#111111');
  assert.deepEqual([saved.dayOfWeek, saved.date, saved.room, saved.color], [3, '2026-12-24', 'Lab 2', undefined]);
  const recurring = form.toEntryData(draft({ day: 4, color: '#333333' }), '#111111');
  assert.deepEqual([recurring.dayOfWeek, recurring.date, recurring.color], [4, undefined, '#333333']);
});

test('addresses fill in the form, and nonsense in them is ignored', () => {
  const read = (params, name = 'class') => route.readNewClass(params, name, { subjects: [maths, physics], entries: [], today: TODAY, hasMarks: false });
  const filled = read({ subjectId: 'maths', initialDay: 'friday', initialStartTime: '02:30 PM', initialEndTime: '15:30', isLab: 'true' });
  assert.deepEqual([filled.subjectId, filled.faculty, filled.day, filled.startTime, filled.endTime, filled.type], ['maths', 'Prof. Rao', 4, '14:30', '15:30', 'lab']);

  const nonsense = read({ subjectId: 'gone', initialDay: '<b>', initialStartTime: '25:99', initialEndTime: 'noon', date: '2026-02-31' });
  assert.deepEqual([nonsense.subjectId, nonsense.day, nonsense.startTime, nonsense.endTime, nonsense.date], ['', undefined, '', '', TODAY]);

  const starts = ['2:30 PM', '2:30 pm', '12:00 AM', '9:05', '25:00', '9:75', '13:00 PM'].map((initialStartTime) => read({ initialStartTime }).startTime);
  assert.deepEqual(starts, ['14:30', '14:30', '00:00', '09:05', '', '', '']);

  assert.deepEqual([read({ date: '2026-12-24' }, 'extra-class').repeat, read({ date: ['2026-12-24', 'x'] }, 'extra-class').date], ['once', '2026-12-24']);
  assert.equal(read({}, 'lab').type, 'lab');
});

test('editing a one-off class keeps it one-off', () => {
  const opened = route.toClassDraft(once('p', '2026-12-24', '9:00', '10:00'), maths);
  assert.deepEqual([opened.repeat, opened.date, opened.startTime], ['once', '2026-12-24', '09:00']);
});

test('a new class starts with what the subject already says', () => {
  const lab = weekly('lab', 2, '14:00', '16:00', { subjectId: 'maths', type: 'lab', room: 'Lab 2' });
  const hall = weekly('hall', 3, '09:00', '10:00', { room: 'Room 5' });
  const entries = [weekly('old', 0, '09:00', '10:00', { subjectId: 'maths', room: 'Room 1' }), lab, hall];
  const open = (params, subjects = [maths, physics]) => route.readNewClass(params, 'class', { subjects, entries, today: TODAY, hasMarks: false });
  assert.deepEqual([open({ subjectId: 'maths' }).room, open({ subjectId: 'maths' }).type], ['Lab 2', 'lab']);
  assert.equal(open({}, [maths]).subjectId, 'maths');

  const suggest = (changes, id) => form.suggestDetails(draft(changes), id, entries);
  assert.deepEqual(suggest({ subjectId: 'maths', type: 'lab', room: 'Lab 2' }, 'physics'), { type: 'lecture', room: 'Room 5' });
  assert.deepEqual(suggest({ subjectId: '', type: 'lab', room: '' }, 'physics'), { type: 'lab', room: '' });
  assert.deepEqual(suggest({ subjectId: '', room: 'Hall 9' }, 'physics'), { type: 'lecture', room: 'Hall 9' });
});

test('adding a class says where it went', () => {
  assert.equal(form.describeAdded(weekly('x', 4, '09:00', '10:00')), 'Class added to every Friday');
  assert.equal(form.describeAdded(once('x', '2026-12-24', '11:00', '12:00')), 'Extra class added on Thu 24 Dec');
});

test('only dates that exist are accepted', () => {
  assert.deepEqual(['2026-12-22', '2026-02-30', '22/12/2026', '', undefined].map(isRealDate), [true, false, false, false, false]);
});

test('classes are listed by subject, weekly first, then by date', () => {
  const entries = [once('extra', '2026-12-22', '08:00', '09:00'), weekly('late', 0, '10:00', '11:00'), weekly('early', 0, '9:00', '10:00'), weekly('wed', 2, '08:00', '09:00')];
  const [first, second] = list.groupClassesBySubject([physics, maths], entries);
  assert.deepEqual([first.subject.name, first.classes.length], ['Mathematics', 0]);
  assert.deepEqual(second.classes.map(({ id }) => id), ['early', 'late', 'wed', 'extra']);
  assert.equal(list.describeClassDay(entries[0]), 'Extra class, Tue 22 Dec');
  assert.equal(list.describeClass(weekly('x', 0, '09:00', '10:00', { type: 'lab', room: 'Lab 2' })), '9:00 – 10:00 AM, lab, Lab 2');
  assert.equal(list.describeSubject(second), '4 classes');
  assert.equal(list.describeSubject(first), 'MA401, Prof. Rao, no classes yet');
  assert.equal(list.describeSubject({ subject: physics, classes: [] }), 'No classes yet');
});

test('a class that moves to another day keeps the weeks before as they were', () => {
  const now = new Date(2026, 11, 22, 10, 42); // Tuesday
  const semester = { semesterStartDate: '2026-12-01', semesterEndDate: '2026-12-31' };
  const { id, ...data } = weekly('moved', 3, '09:00', '10:00');
  const editing = weekly('old', 1, '09:00', '10:00');
  const next = planClassChange({ data, countsFrom: 'today', editing, now, createId: () => 'new' });
  assert.deepEqual(next.map((entry) => [entry.id, entry.dayOfWeek, entry.startsOn, entry.endsOn]), [['old', 1, undefined, '2026-12-22'], ['new', 3, '2026-12-22', undefined]]);

  const count = (entries) => schedule.listClassesToDate(entries, now, { semester }).length;
  assert.equal(count(next), count([editing]), 'moving a class must not add classes to the past');
  assert.deepEqual(schedule.getClassesOnDate(next, '2026-12-24', { semester }).map((entry) => entry.id), ['new']);
  assert.deepEqual(schedule.getClassesOnDate(next, '2026-12-29', { semester }), []);
  assert.deepEqual(list.groupClassesBySubject([physics, maths], next).flatMap(({ classes }) => classes.map((entry) => entry.id)), ['new']);

  // Moved again on the same day: the entry in between never took place.
  const again = planClassChange({ data: { ...data, dayOfWeek: 4 }, countsFrom: 'today', editing: next[1], now, createId: () => 'x' });
  assert.deepEqual(again.map((entry) => [entry.id, entry.dayOfWeek, entry.startsOn]), [['new', 4, '2026-12-22']]);
});

test('a new class counts from the day the student picks', () => {
  const now = new Date(2026, 11, 22, 10, 42);
  const { id, ...data } = weekly('x', 0, '09:00', '10:00');
  const [fromToday] = planClassChange({ data, countsFrom: 'today', now, createId: () => 'n' });
  const [fromStart] = planClassChange({ data, countsFrom: 'semesterStart', now, createId: () => 'n' });
  const count = (entry) => schedule.listClassesToDate([entry], now, { semester: { semesterStartDate: '2026-12-01' } }).length;
  assert.deepEqual([count(fromToday), count(fromStart)], [0, 3]);
  assert.equal(changesPastWeeks(0, undefined, { semesterStartDate: '2026-12-01' }, '2026-12-22'), true);
  assert.equal(changesPastWeeks(0, undefined, { semesterStartDate: '2027-01-01' }, '2026-12-22'), false);
  assert.equal(changesPastWeeks(1, weekly('old', 1, '09:00', '10:00'), { semesterStartDate: '2026-12-01' }, '2026-12-22'), false);
});
