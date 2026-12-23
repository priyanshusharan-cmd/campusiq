import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

// The status looks need the theme's colours, but not its React provider.
const colors = createLoader();
const load = createLoader({ '@/theme': { ...colors('src/theme/colors.ts'), ...colors('src/theme/colorMath.ts') } });
const layout = load('src/features/timetable/timelineLayout.ts');
const week = load('src/features/timetable/weekDates.ts');
const schedule = load('src/features/timetable/daySchedule.ts');
const marks = load('src/features/timetable/dayMarks.ts');

// 22 December 2026 is a Tuesday.
const TODAY = '2026-12-22';
const NOW = new Date('2026-12-22T10:42:00');
const college = { startTime: '08:00', endTime: '18:00' };
const night = { startTime: '18:00', endTime: '02:00' };
const slot = (startTime, endTime) => ({ startTime, endTime });
const place = (slots, hours = college) => layout.placeClasses(slots, (item) => item, hours);

test('the timeline runs from the first class to the last, and keeps the current time in view', () => {
  const span = (slots, now = null, hours = college) => layout.getTimelineSpan(slots, hours, now);
  assert.deepEqual(span([]), { window: { start: 480, end: 1080 }, now: null });
  assert.deepEqual(span([slot('09:00', '10:00'), slot('13:00', '14:30')]).window, { start: 540, end: 900 });
  assert.deepEqual(span([slot('07:30', '08:30'), slot('18:00', '19:10')]).window, { start: 420, end: 1200 });
  assert.deepEqual(span([slot('11:00', '12:00')], NOW), { window: { start: 600, end: 720 }, now: 642 });
  assert.deepEqual(span([slot('11:00', '12:00')], new Date('2026-12-22T21:00:00')), { window: { start: 660, end: 720 }, now: null });
  assert.deepEqual(span([], null, night).window, { start: 1080, end: 1560 });
  assert.equal(span([], new Date('2026-12-22T00:45:00'), night).now, 1485);
  assert.equal(layout.getHourMarks({ start: 480, end: 1080 }).length, 11);
});

test('overlapping classes share the width and the next class gets it back', () => {
  const placed = place([slot('09:00', '11:00'), slot('10:00', '11:00'), slot('10:30', '12:00'), slot('12:00', '13:00')]);
  assert.deepEqual(placed.map(({ lane, lanes }) => [lane, lanes]), [[0, 3], [1, 3], [2, 3], [0, 1]]);
  const reused = place([slot('09:00', '12:00'), slot('09:00', '10:00'), slot('10:00', '11:00')]);
  assert.deepEqual(reused.map(({ lane, lanes }) => [lane, lanes]), [[0, 2], [1, 2], [1, 2]]);
});

test('classes after midnight come after the evening in an overnight college', () => {
  const placed = place([slot('00:30', '01:30'), slot('23:00', '00:30')], night);
  assert.deepEqual(placed.map(({ start, end }) => [start, end]), [[1380, 1470], [1470, 1530]]);
});

test('short classes make the day taller, up to a limit', () => {
  assert.equal(layout.getHourHeight([]), 66);
  assert.equal(layout.getHourHeight(place([slot('09:00', '09:45')])), 72);
  assert.equal(layout.getHourHeight(place([slot('09:00', '09:15')])), 100);
});

test('free time leaves out short breaks and is cut at whole hours', () => {
  const window = { start: 480, end: 780 };
  const taken = [{ start: 540, end: 590 }, { start: 600, end: 650 }];
  assert.deepEqual(layout.getGaps(taken, window), [{ start: 480, end: 540 }, { start: 650, end: 780 }]);
  assert.deepEqual(layout.splitIntoSlots({ start: 650, end: 780 }), [{ start: 650, end: 720 }, { start: 720, end: 780 }]);
  assert.deepEqual(layout.splitIntoSlots({ start: 480, end: 510 }), [{ start: 480, end: 510 }]);
  assert.equal(layout.nameGap({ start: 720, end: 780 }), 'Lunch');
  assert.equal(layout.nameGap({ start: 720, end: 900 }), 'Free until 3:00');
  assert.equal(layout.nameGap({ start: 600, end: 660 }), 'Free until 11:00');
  assert.equal(layout.isFreeAt(595, taken), true);
  assert.equal(layout.isFreeAt(540, taken), false);
});

test('daylight is dark at night, low at dusk and full at midday', () => {
  assert.deepEqual([2, 9, 11, 12.5, 18, 22, 26].map((hour) => layout.getDaylight(hour * 60)), [0, 1, 2, 3, 1, 0, 0]);
});

test('a week starts on the day chosen in settings', () => {
  assert.equal(week.getWeekDates(TODAY, 0)[0], '2026-12-21');
  assert.equal(week.getWeekDates(TODAY, 1)[0], '2026-12-20');
  assert.equal(week.formatWeek(week.getWeekDates(TODAY, 0), TODAY), '21 – 27 Dec');
  assert.equal(week.formatWeek(week.getWeekDates('2026-12-30', 0), TODAY), '28 Dec – 3 Jan 2027');
});

test('the week leaves out a weekend day with nothing on it', () => {
  const day = (date, classes = [], isToday = false) => ({ date, classes, isToday });
  const kept = week.hideFreeWeekend([day('2026-12-25'), day('2026-12-26', ['class']), day('2026-12-27')], TODAY);
  assert.deepEqual(kept.map(({ date }) => date), ['2026-12-25', '2026-12-26']);
  assert.equal(week.hideFreeWeekend([day('2026-12-27', [], true)], TODAY).length, 1);
  assert.equal(week.hideFreeWeekend([day('2026-12-27')], '2026-12-27').length, 1);
});

test('week labels stay short but never stand for two subjects', () => {
  const { getShortLabels } = load('src/features/timetable/subjectLabels.ts');
  const subject = (id, name, shortName, code = '') => ({ id, name, shortName, code });
  const labels = getShortLabels([subject('a', 'Data Structures', 'DS'), subject('b', 'Database Systems', 'DS', 'CS302'), subject('c', 'Computer Networks', 'CN')]);
  assert.deepEqual([...labels.values()], ['DSt', 'DSy', 'CN']);
  const twins = getShortLabels([subject('a', 'Engineering Physics', 'EP', 'PH101'), subject('b', 'Engineering Practice', 'EP')]);
  assert.deepEqual([...twins.values()], ['EPh', 'EPr']);
  const longNames = getShortLabels([subject('a', 'Electromagnetism Laboratory', 'EL', 'PH102'), subject('b', 'Electronics Laboratory', 'EL')]);
  assert.deepEqual([...longNames.values()], ['PH102', 'EL'], 'the code tells apart what the names cannot');
});

const entry = (id, startTime, endTime, extra = {}) => ({ id, subjectId: 'maths', dayOfWeek: 1, startTime, endTime, room: '', type: 'lecture', ...extra });
const record = (timetableEntryId, date, status, subjectId = 'maths') => ({ id: `${timetableEntryId}-${date}`, subjectId, date, status, timetableEntryId, markedAt: new Date(0) });
const outlook = { subjectId: 'maths', totalClasses: 10, percentage: 90, target: 75, canMiss: 2, needToAttend: 0 };
const semester = { semesterStartDate: '2026-12-01', semesterEndDate: '2026-12-31' };
const getDay = (date, changes = {}) =>
  schedule.getDaySchedule(date, { entries: [entry('a', '09:00', '10:00'), entry('b', '10:00', '11:00'), entry('c', '11:00', '12:00')], records: [], events: {}, semester, attendance: [outlook], collegeHours: college, addSubjects: (list) => list, now: NOW, ...changes });
const states = (day) => day.classes.map((item) => schedule.describeClassState(item, day.isToday));

test('each class says where it is in the day, or what was marked', () => {
  assert.deepEqual(states(getDay(TODAY)), ['Not marked yet', 'Happening now', 'Can miss 2 more']);
  assert.deepEqual(states(getDay('2026-12-15')), ['Counted as attended', 'Counted as attended', 'Counted as attended']);
  assert.deepEqual(states(getDay(TODAY, { records: [record('a', TODAY, 'absent')] }))[0], 'Missed');
});

test('an overnight college stays on the same day until it closes', () => {
  const { getCollegeDate } = load('src/lib/classTime.ts');
  const lateClass = { entries: [entry('late', '23:00', '00:30'), entry('later', '00:30', '01:30')], collegeHours: night };
  const moments = (now) => getDay(TODAY, { ...lateClass, now: new Date(now) }).classes.map(({ entry: { id }, moment }) => `${id} ${moment}`).sort();
  assert.deepEqual(moments('2026-12-22T23:40:00'), ['late now', 'later later']);
  assert.deepEqual(moments('2026-12-23T00:45:00'), ['late past', 'later now']);
  assert.equal(getCollegeDate(new Date('2026-12-23T00:45:00'), night), TODAY);
  assert.equal(getCollegeDate(new Date('2026-12-23T00:45:00'), college), '2026-12-23');
});

test('the note joins the room and the outlook, and gives odd times in full', () => {
  const note = (date, changes) => getDay(date, changes).classes.map((item) => schedule.describeClassNote(item, date === TODAY));
  assert.deepEqual(note(TODAY, { entries: [entry('a', '09:00', '10:00', { room: 'Room 201' }), entry('c', '11:10', '12:00', { room: 'Room 202' })] }), ['Room 201, not marked yet', '11:10 – 12:00, Room 202, can miss 2']);
  assert.deepEqual(note('2026-12-29', { entries: [entry('a', '09:00', '10:00', { type: 'lab' })] }), ['Lab, can miss 2']);
});

test('holidays and dates outside the semester have no classes, and say why', () => {
  const holiday = getDay(TODAY, { events: { [TODAY]: 'holiday' } });
  assert.deepEqual([holiday.classes.length, holiday.event], [0, 'holiday']);
  const january = getDay('2027-01-05');
  assert.deepEqual([january.classes.length, january.isInSemester], [0, false]);
});

const sources = (changes = {}) => ({ subjectIds: new Set(['maths']), entries: [entry('a', '09:00', '10:00'), entry('b', '10:00', '10:30')], records: [], events: {}, semester, ...changes });

test('calendar marks combine the classes of a day, and unmarked ones count as attended', () => {
  const getMark = (records, events) => marks.getDayMarks(sources({ records, events: events ?? {} }), NOW)['2026-12-15'];
  const at = (id, status) => record(id, '2026-12-15', status);
  assert.equal(getMark([]), 'assumed');
  assert.equal(getMark([at('a', 'present')]), 'present');
  assert.equal(getMark([at('a', 'absent')]), 'mixed');
  assert.equal(getMark([at('a', 'absent'), at('b', 'absent')]), 'absent');
  assert.equal(getMark([at('a', 'cancelled'), at('b', 'cancelled')]), 'cancelled');
  assert.equal(getMark([at('a', 'cancelled'), at('b', 'present')]), 'present');
  assert.equal(getMark([at('a', 'present')], { '2026-12-15': 'exam' }), 'exam');
});

test('marks of an older semester stay out of this one', () => {
  const old = record('z', '2026-12-16', 'absent', 'last-year');
  assert.equal(marks.getDayMarks(sources({ records: [old] }), NOW)['2026-12-16'], undefined);
  assert.equal(marks.summarizeDay('2026-12-16', sources({ records: [old] })).records.length, 0);
});

test('a day offers only what makes sense for it', () => {
  const changes = (date, extra) => marks.getDayChanges(marks.summarizeDay(date, sources(extra)), date, NOW);
  assert.deepEqual(changes(TODAY), ['attended', 'missed', 'holiday', 'exam']);
  assert.deepEqual(changes('2026-12-29'), ['missed', 'holiday', 'exam']);
  assert.deepEqual(changes('2026-12-23'), ['holiday', 'exam']);
  assert.deepEqual(changes(TODAY, { events: { [TODAY]: 'exam' } }), ['attended', 'missed', 'holiday', 'clear']);
});

test('a day says what is saved, and what a change would remove', () => {
  const summary = marks.summarizeDay(TODAY, sources({ records: [record('a', TODAY, 'present')] }));
  assert.equal(marks.describeDay(summary, false), '1 attended, 1 not marked.');
  assert.match(marks.describeLoss(summary, 'missed'), /replaces the mark/);
  assert.match(marks.describeLoss(summary, 'clear'), /removes the mark\./);
  const holiday = marks.summarizeDay(TODAY, sources({ events: { [TODAY]: 'holiday' }, records: [record('a', TODAY, 'holiday'), record('b', TODAY, 'holiday')] }));
  assert.equal(marks.describeLoss(holiday, 'attended'), null);
  assert.match(marks.describeLoss(holiday, 'clear'), /removes the 2 marks and the holiday/);
  assert.equal(marks.describeDay(marks.summarizeDay('2026-12-23', sources()), false), 'No classes on this day.');
});
