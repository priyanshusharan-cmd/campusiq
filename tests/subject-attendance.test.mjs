import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const load = createLoader();
const lib = load('src/lib/index.ts');
const { formatPercent } = load('src/lib/percent.ts');
const { describeOverall, sortByUrgency } = load('src/features/attendance/overview.ts');
const { getMonthlyTrend } = load('src/features/attendance/monthlyTrend.ts');
const { forecastRecovery, listUpcomingClasses } = load('src/features/attendance/recovery.ts');
const { answerSubject, describeWhatIf } = load('src/features/attendance/subjectAnswer.ts');
const { getDayMarks, listPastClasses, matchesFilter, splitTheoryAndLab } = load('src/features/attendance/classHistory.ts');

// Mondays: 7, 14, 21 and 28 December 2026. "Now" is Tuesday 22 December, 10:42.
const now = new Date('2026-12-22T10:42:00');
const semester = { semesterStartDate: '2026-12-01', semesterEndDate: '2027-01-31' };
const maths = { id: 'maths', name: 'Mathematics', shortName: 'M', color: '#000000', credits: 4 };
const weekly = (id, dayOfWeek, startTime = '09:00', endTime = '10:00', type = 'lecture') =>
  ({ id, subjectId: 'maths', dayOfWeek, startTime, endTime, room: '', type });
const mark = (date, status, timetableEntryId, id = `${date}-${status}-${timetableEntryId}`) =>
  ({ id, subjectId: 'maths', date, status, timetableEntryId, markedAt: new Date(0) });
const sources = overrides => ({ entries: [], records: [], events: {}, semester, now, ...overrides });
const count = (present, absent, target = 75, name = 'Mathematics') => {
  const totalClasses = present + absent;
  return {
    subjectId: 'maths', subjectName: name, present, absent, totalClasses, target,
    percentage: lib.calcAttendancePercentage(present, totalClasses),
    canMiss: lib.calcCanMiss(present, totalClasses, target),
    needToAttend: lib.calcNeedToAttend(present, totalClasses, target),
  };
};

test('a percentage just under the target never rounds up to it', () => {
  assert.equal(formatPercent(84.62, 85), '84.6%');
  assert.equal(formatPercent(84.99, 85), '84.9%');
  assert.equal(formatPercent(84.2, 85), '84%');
  assert.equal(formatPercent(85.4, 85), '85%');
});

test('subjects below target come first and subjects without classes last', () => {
  const list = [count(0, 0, 75, 'New'), count(9, 1, 75, 'Safe'), count(6, 4, 75, 'Low'), count(3, 1, 75, 'Edge'), count(4, 6, 75, 'Lowest'), count(1, 1, 0, 'Free')];
  assert.deepEqual(sortByUrgency(list).map(item => item.subjectName), ['Lowest', 'Low', 'Edge', 'Safe', 'Free', 'New']);
});

test('the overall lines compare with the target and give the count', () => {
  const overall = (present, absent, target = 75) => ({ ...count(present, absent, target), total: present + absent });
  assert.equal(describeOverall(overall(0, 0)).title, 'No classes counted yet');
  assert.deepEqual(describeOverall(overall(7, 3)), { title: 'Below your 75% target', detail: '7 of 10 classes attended' });
  assert.equal(describeOverall(overall(9, 1)).title, 'Above your 75% target');
  assert.equal(describeOverall(overall(3, 1)).title, 'Right on your 75% target');
  assert.equal(describeOverall(overall(1, 0)).detail, '1 of 1 class attended');
});

test('the trend shows each month end and finishes at the current percentage', () => {
  const longSemester = { semesterStartDate: '2026-10-20', semesterEndDate: '2027-01-31' };
  const records = [mark('2026-10-26', 'absent', 'w'), mark('2026-11-02', 'present', 'w'), mark('2026-12-14', 'absent', 'w')];
  const input = sources({ entries: [weekly('w', 0)], records, semester: longSemester });
  const trend = getMonthlyTrend([maths], 75, input);
  // October: 0 of 1. November: 5 of 6. December so far: 7 of 9.
  assert.deepEqual(trend, [{ label: 'Oct', value: 0 }, { label: 'Nov', value: 83.33 }, { label: 'Dec', value: 77.78 }]);
  const current = lib.summarizeOverallAttendance([lib.summarizeSubjectAttendance(maths, 75, input)], 75);
  assert.equal(trend[2].value, current.percentage);
});

test('the trend leaves out months without classes, and future semesters', () => {
  assert.deepEqual(getMonthlyTrend([maths], 75, sources({})), []);
  assert.deepEqual(getMonthlyTrend([maths], 75, sources({ entries: [weekly('w', 0)], semester: { semesterStartDate: '2027-01-04' } })), []);
});

test('upcoming classes skip what is over, marked, on a holiday or after the semester', () => {
  const entries = [weekly('early', 1), weekly('late', 1, '14:00', '15:00'), weekly('monday', 0)];
  const upcoming = overrides => listUpcomingClasses('maths', sources({ entries, ...overrides }), 4).map(({ date, entry }) => `${date} ${entry.id}`);
  assert.deepEqual(upcoming({}), ['2026-12-22 late', '2026-12-28 monday', '2026-12-29 early', '2026-12-29 late']);
  assert.equal(upcoming({ records: [mark('2026-12-22', 'present', 'late')] })[0], '2026-12-28 monday');
  assert.equal(upcoming({ events: { '2026-12-28': 'holiday' } })[1], '2026-12-29 early');
  assert.deepEqual(upcoming({ semester: { semesterEndDate: '2026-12-27' } }), ['2026-12-22 late']);
  assert.deepEqual(upcoming({ entries: [] }), []);
});

test('the recovery forecast ends on the class that reaches the target', () => {
  const attendance = count(7, 3); // 70%, needs 2
  const recovery = forecastRecovery(attendance, sources({ entries: [weekly('w', 0)] }));
  assert.equal(recovery.reachesTarget, true);
  assert.deepEqual(recovery.steps.map(({ date, percentage, weather }) => [date, percentage, weather]), [
    ['2026-12-28', 72.73, 'rain'],
    ['2027-01-04', 75, 'cloudy'],
  ]);
  assert.deepEqual(answerSubject(attendance, recovery), { title: 'Attend the next 2 to be safe', detail: 'What happens if you go to each one:' });
});

test('the answer is honest when the target is out of reach', () => {
  const attendance = count(2, 8);
  const recovery = forecastRecovery(attendance, sources({ entries: [weekly('w', 0)] }));
  assert.equal(recovery.reachesTarget, false);
  // Mondays left: 28 December, then 4, 11, 18 and 25 January.
  assert.deepEqual(answerSubject(attendance, recovery), { title: "You can't get back to 75%", detail: 'Going to all 5 classes left gets you to 47%:' });
  assert.equal(forecastRecovery(count(9, 1, 100), sources({})), null);
  assert.equal(answerSubject(count(9, 1, 100), null).title, "You can't get back to 100%");
  assert.equal(answerSubject(count(7, 3), forecastRecovery(count(7, 3), sources({}))).detail, 'That gets you back to 75%.');
});

test('the answer covers subjects that are safe, on the edge, new or without a target', () => {
  assert.equal(forecastRecovery(count(9, 1), sources({})), null);
  assert.deepEqual(answerSubject(count(9, 1), null), { title: 'You can miss 2 more', detail: 'Missing the next one takes you from 90% to 82%.' });
  assert.equal(answerSubject(count(4, 0), null).title, 'You can miss one more');
  assert.deepEqual(answerSubject(count(3, 1), null), { title: "Don't miss the next one", detail: 'Missing the next one takes you from 75% to 60%, below your 75% target.' });
  assert.equal(answerSubject(count(0, 0), null).title, 'No classes counted yet');
  assert.equal(answerSubject(count(1, 1, 0), null).title, 'You can miss any class');
});

test('what if: missing and attending show the new percentage and what follows', () => {
  assert.deepEqual(describeWhatIf(count(9, 1), 'miss', 3), {
    weather: 'rain', title: 'You would be at 69%', detail: 'Below your 75% target. You would have to attend the next 3 classes after that.',
  });
  assert.equal(describeWhatIf(count(9, 1), 'miss', 2).detail, 'That meets your 75% target. You could not miss another one.');
  assert.equal(describeWhatIf(count(9, 1), 'attend', 6).detail, 'That meets your 75% target. You could still miss 4 more.');
});

test('history lists marked, unmarked and removed classes, newest first, and agrees with the totals', () => {
  const entries = [weekly('w', 0), weekly('lab', 0, '14:00', '16:00', 'lab')];
  const records = [mark('2026-12-07', 'absent', 'w'), mark('2026-12-14', 'cancelled', 'lab'), mark('2026-12-09', 'absent', 'deleted')];
  const input = sources({ entries, records });
  const classes = listPastClasses('maths', input);
  assert.deepEqual(classes.map(({ date, status, type }) => `${date} ${status} ${type}`), [
    '2026-12-21 assumed lab', '2026-12-21 assumed lecture',
    '2026-12-14 cancelled lab', '2026-12-14 assumed lecture',
    '2026-12-09 absent lecture',
    '2026-12-07 assumed lab', '2026-12-07 absent lecture',
  ]);
  const summary = lib.summarizeSubjectAttendance(maths, 75, input);
  const matching = filter => classes.filter(item => matchesFilter(item, filter)).length;
  assert.equal(matching('present'), summary.present);
  assert.equal(matching('assumed'), summary.assumed);
  assert.equal(matching('absent'), summary.absent);
  assert.equal(matching('all'), 7);
  assert.equal(new Set(classes.map(({ key }) => key)).size, 7);
});

test('a calendar day shows the status that matters most', () => {
  const day = (date, ...statuses) => statuses.map((status, index) => ({ key: `${date}${index}`, date, status, type: 'lecture' }));
  const marks = getDayMarks([
    ...day('2026-12-01', 'present', 'absent'), ...day('2026-12-02', 'absent', 'cancelled'), ...day('2026-12-03', 'present', 'assumed'),
    ...day('2026-12-04', 'assumed'), ...day('2026-12-05', 'cancelled'), ...day('2026-12-06', 'holiday'),
  ], { '2026-12-05': 'exam' });
  assert.deepEqual([...marks.values()], ['mixed', 'absent', 'present', 'assumed', 'exam', 'holiday']);
});

test('theory and lab are counted apart and add up to the subject', () => {
  const entries = [weekly('w', 0), weekly('lab', 0, '14:00', '16:00', 'lab')];
  const records = [mark('2026-12-07', 'absent', 'lab'), mark('2026-12-14', 'absent', 'w'), mark('2026-12-21', 'absent', 'deleted'), mark('2026-12-21', 'present', 'lab')];
  const input = sources({ entries, records });
  const { theory, lab } = splitTheoryAndLab(maths, 75, input);
  const total = lib.summarizeSubjectAttendance(maths, 75, input);
  assert.deepEqual([theory.present, theory.absent], [1, 2]);
  assert.deepEqual([lab.present, lab.absent], [2, 1]);
  assert.equal(theory.totalClasses + lab.totalClasses, total.totalClasses);
  assert.equal(splitTheoryAndLab(maths, 75, sources({ entries: [weekly('w', 0)] })), null);
});
