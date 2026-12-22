import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const lib = createLoader()('src/lib/index.ts');

// 21 December 2026 is a Monday.
const MONDAY = '2026-12-21';
const at = (date, time) => new Date(`${date}T${time}:00`);
const weekly = (id, dayOfWeek, startTime = '09:00', endTime = '10:00', subjectId = 'maths') =>
  ({ id, subjectId, dayOfWeek, startTime, endTime, room: '', type: 'lecture' });
const extra = (id, date, startTime = '09:00', endTime = '10:00') =>
  ({ ...weekly(id, lib.getDayOfWeek(date), startTime, endTime), date });
const mark = (date, status, timetableEntryId, id = `${date}-${status}-${timetableEntryId}`) =>
  ({ id, subjectId: 'maths', date, status, timetableEntryId, markedAt: new Date(0) });
const ids = classes => classes.map(({ id }) => id);

const maths = { id: 'maths', name: 'Mathematics', shortName: 'M', color: '#000000', credits: 4 };
const semester = { semesterStartDate: '2026-12-01', semesterEndDate: '2026-12-31' };
const summarize = (sources, subject = maths, target = 75) =>
  lib.summarizeSubjectAttendance(subject, target, { entries: [], records: [], events: {}, semester, ...sources });

test('times compare by clock, in 24-hour or AM/PM form', () => {
  assert.equal(lib.timeToMinutes('09:05'), 545);
  assert.equal(lib.timeToMinutes('9:05'), 545);
  assert.equal(lib.timeToMinutes('12:00 AM'), 0);
  assert.equal(lib.timeToMinutes('12:30 pm'), 750);
  assert.equal(lib.timeToMinutes('02:30 PM'), 870);
  assert.equal(lib.timeToMinutes(''), 0);
  assert.equal(lib.formatTime('14:05'), '2:05 PM');
  assert.equal(lib.formatTime('0:00'), '12:00 AM');
});

test('a dated extra class happens only on its own date', () => {
  const entries = [weekly('late', 0, '10:00', '11:00'), weekly('early', 0, '9:00', '10:00'), extra('extra', MONDAY, '12:00', '13:00')];
  assert.deepEqual(ids(lib.getClassesOnDate(entries, MONDAY)), ['early', 'late', 'extra']);
  assert.deepEqual(ids(lib.getClassesOnDate(entries, '2026-12-28')), ['early', 'late']);
  assert.deepEqual(ids(lib.getWeeklyClasses(entries, 0)), ['early', 'late']);
});

test('holidays, exam days and dates outside the semester have no classes', () => {
  const entries = [weekly('monday', 0), extra('extra', MONDAY, '12:00', '13:00')];
  assert.deepEqual(lib.getClassesOnDate(entries, MONDAY, { events: { [MONDAY]: 'holiday' } }), []);
  assert.deepEqual(lib.getClassesOnDate(entries, MONDAY, { events: { [MONDAY]: 'exam' } }), []);
  assert.deepEqual(lib.getClassesOnDate(entries, MONDAY, { semester: { semesterEndDate: '2026-12-20' } }), []);
  assert.deepEqual(lib.getClassesOnDate(entries, MONDAY, { semester: { semesterStartDate: '2026-12-22' } }), []);
  assert.equal(lib.getClassesOnDate(entries, MONDAY, { semester: { semesterStartDate: MONDAY, semesterEndDate: MONDAY } }).length, 2);
  assert.equal(lib.getClassesOnDate(entries, MONDAY, { semester: null }).length, 2);
});

test('a class is over once its end time passes, including past midnight', () => {
  const day = weekly('day', 0);
  assert.equal(lib.hasClassEnded(day, MONDAY, at(MONDAY, '09:59')), false);
  assert.equal(lib.hasClassEnded(day, MONDAY, at(MONDAY, '10:00')), true);
  const night = weekly('night', 0, '23:00', '00:30');
  assert.equal(lib.hasClassEnded(night, MONDAY, at(MONDAY, '23:59')), false);
  assert.equal(lib.hasClassEnded(night, MONDAY, at('2026-12-22', '00:29')), false);
  assert.equal(lib.hasClassEnded(night, MONDAY, at('2026-12-22', '00:30')), true);
});

test('a class fits college hours that run past midnight', () => {
  const nightShift = { startTime: '18:00', endTime: '02:00' };
  assert.equal(lib.isWithinHours({ startTime: '23:30', endTime: '00:30' }, nightShift), true);
  assert.equal(lib.isWithinHours({ startTime: '00:30', endTime: '01:30' }, nightShift), true);
  assert.equal(lib.isWithinHours({ startTime: '01:30', endTime: '02:30' }, nightShift), false);
  assert.equal(lib.isWithinHours({ startTime: '17:00', endTime: '18:30' }, nightShift), false);
  const dayShift = { startTime: '08:00', endTime: '18:00' };
  assert.equal(lib.isWithinHours({ startTime: '08:00', endTime: '18:00' }, dayShift), true);
  assert.equal(lib.isWithinHours({ startTime: '07:00', endTime: '09:00' }, dayShift), false);
  assert.equal(lib.isWithinHours({ startTime: '17:30', endTime: '18:30' }, dayShift), false);
});

test('unmarked classes count as attended only when they took place and are over', () => {
  // Mondays in the semester so far: 7, 14 and 21 December.
  const entries = [weekly('monday', 0), extra('extra', '2026-12-09')];
  const past = now => lib.getPastScheduledClasses('maths', entries, { '2026-12-14': 'holiday' }, '2026-12-01', '2026-12-31', now);
  assert.deepEqual(past(at(MONDAY, '09:30')), [
    { dateStr: '2026-12-07', entryId: 'monday' },
    { dateStr: '2026-12-09', entryId: 'extra' },
  ]);
  assert.equal(past(at(MONDAY, '10:00')).length, 3);
  assert.equal(summarize({ entries, now: at(MONDAY, '09:30') }).assumed, 3);
});

test('counting stops when the semester ends', () => {
  const result = summarize({ entries: [weekly('monday', 0)], semester: { semesterStartDate: '2026-12-01', semesterEndDate: '2026-12-15' }, now: at('2027-02-01', '12:00') });
  assert.equal(result.totalClasses, 2);
});

test('a subject summary adds marked and unmarked classes and uses its own target', () => {
  const entries = [weekly('monday', 0)];
  const records = [mark('2026-12-07', 'absent', 'monday'), mark('2026-12-14', 'cancelled', 'monday')];
  const summary = summarize({ entries, records, now: at(MONDAY, '12:00') }, { ...maths, attendanceTarget: 60 });
  assert.deepEqual(
    [summary.present, summary.assumed, summary.absent, summary.cancelled, summary.totalClasses, summary.percentage, summary.target],
    [1, 1, 1, 1, 2, 50, 60]
  );
  assert.equal(summary.status, 'critical');
});

test('one class never counts twice when its record has no class id or an old one', () => {
  const entries = [weekly('new-id', 0)];
  const now = at(MONDAY, '12:00');
  const deletedClass = summarize({ entries, records: [mark('2026-12-07', 'absent', 'old-id')], now });
  assert.deepEqual([deletedClass.present, deletedClass.absent], [2, 1]);
  const withoutId = summarize({ entries, records: [mark('2026-12-07', 'present', undefined)], now });
  assert.deepEqual([withoutId.present, withoutId.absent], [3, 0]);
  // Two classes on one day and one old record: the other class is still counted.
  const twoClasses = summarize({ entries: [...entries, weekly('second', 0, '14:00', '15:00')], records: [mark('2026-12-07', 'absent', 'old-id')], now });
  assert.deepEqual([twoClasses.present, twoClasses.absent], [4, 1]);
});

test('marking a class finds the record that already stands for it', () => {
  const entries = [weekly('first', 0), weekly('second', 0, '14:00', '15:00')];
  const old = mark(MONDAY, 'absent', 'old-id');
  const find = (entryId, records) => lib.findClassRecord('maths', { dateStr: MONDAY, entryId }, { entries, records });
  assert.equal(find('first', [old]), old);
  assert.equal(find('second', [old]), undefined);
  const linked = mark(MONDAY, 'present', 'second');
  assert.equal(find('second', [old, linked]), linked);
  assert.equal(find(undefined, [old]), undefined);
});

test('overall attendance reports the target, what recovery takes and how much is assumed', () => {
  const entries = [weekly('monday', 0)];
  const summary = summarize({ entries, records: [mark('2026-12-07', 'absent', 'monday')], now: at(MONDAY, '12:00') });
  const overall = lib.summarizeOverallAttendance([summary], 75);
  assert.deepEqual(overall, { present: 2, absent: 1, total: 3, assumed: 2, percentage: 66.67, target: 75, canMiss: 0, needToAttend: 1 });
});

test('canMiss and needToAttend match their definitions for every small case', () => {
  const targets = [1, 33.3, 50, 60, 66.67, 70, 75, 80, 82.35, 85, 90, 95, 99.9, 100];
  // Whole numbers throughout, so the check itself has no rounding.
  const meets = (present, total, target) => present * 10000 >= Math.round(target * 100) * total;
  for (const target of targets) {
    for (let total = 1; total <= 60; total++) {
      for (let present = 0; present <= total; present++) {
        const label = `${present}/${total} at ${target}%`;
        const canMiss = lib.calcCanMiss(present, total, target);
        const needToAttend = lib.calcNeedToAttend(present, total, target);
        if (meets(present, total, target)) {
          assert.equal(needToAttend, 0, label);
          assert.ok(meets(present, total + canMiss, target), label);
          assert.ok(!meets(present, total + canMiss + 1, target), label);
        } else {
          assert.equal(canMiss, 0, label);
          if (needToAttend === Infinity) {
            assert.equal(target, 100, label);
          } else {
            assert.ok(meets(present + needToAttend, total + needToAttend, target), label);
            assert.ok(!meets(present + needToAttend - 1, total + needToAttend - 1, target), label);
          }
        }
      }
    }
  }
});

test('extreme targets and an empty subject have sensible limits', () => {
  assert.equal(lib.calcCanMiss(5, 10, 0), Infinity);
  assert.equal(lib.calcNeedToAttend(0, 10, 0), 0);
  assert.equal(lib.calcCanMiss(10, 10, 100), 0);
  assert.equal(lib.calcNeedToAttend(10, 10, 100), 0);
  assert.equal(lib.calcNeedToAttend(9, 10, 100), Infinity);
  assert.equal(lib.calcCanMiss(0, 0, 75), 0);
  assert.equal(lib.calcNeedToAttend(0, 0, 75), 0);
});

test('getSkipVerdict separates every situation', () => {
  const verdict = (present, total, target = 75) => lib.getSkipVerdict({ present, total, target });
  assert.deepEqual(verdict(18, 20), { kind: 'safe', canMiss: 4, needToAttend: 0, percentage: 90, ifSkipped: 85.71 });
  assert.equal(verdict(16, 20).kind, 'last');
  assert.equal(verdict(15, 20).kind, 'locked');
  assert.equal(verdict(10, 13).kind, 'locked'); // 76.9%, above the target but with nothing to spare
  assert.deepEqual(verdict(14, 20), { kind: 'recover', canMiss: 0, needToAttend: 4, percentage: 70, ifSkipped: 66.67 });
  assert.equal(verdict(9, 10, 100).needToAttend, Infinity);
  assert.equal(verdict(0, 0).kind, 'new');
  assert.equal(verdict(0, 0).ifSkipped, 0);
});

test('the insight never says "at the target" to a student who is below it', () => {
  assert.equal(lib.getAttendanceInsight(14, 20, 75), 'You are at 70%. Attend the next 4 classes to reach 75%.');
  assert.equal(lib.getAttendanceInsight(15, 20, 75), 'You are at 75%. Missing the next class takes you below 75%.');
  assert.equal(lib.getAttendanceInsight(16, 20, 75), 'You are at 80%. You can miss 1 class and stay at or above 75%.');
  assert.match(lib.getAttendanceInsight(9, 10, 100), /can no longer reach 100%/);
  assert.match(lib.getAttendanceInsight(9, 10, 0), /no limit/);
  assert.equal(lib.getAttendanceInsight(0, 0, 75), 'No classes counted yet.');
});

test('getDayStatus follows a student through the day', () => {
  const classes = [weekly('a', 0, '9:00', '10:00'), weekly('b', 0, '11:00', '12:00'), weekly('c', 0, '23:00', '00:30')];
  const status = now => {
    const { current, next, ...rest } = lib.getDayStatus(classes, now);
    return { current: current?.id ?? null, next: next?.id ?? null, ...rest };
  };
  assert.deepEqual(status('08:45'), { current: null, next: 'a', minutesToNext: 15, minutesLeft: null, remaining: 3, done: 0 });
  assert.deepEqual(status('09:00'), { current: 'a', next: 'b', minutesToNext: 120, minutesLeft: 60, remaining: 3, done: 0 });
  assert.deepEqual(status('10:00'), { current: null, next: 'b', minutesToNext: 60, minutesLeft: null, remaining: 2, done: 1 });
  assert.deepEqual(status('23:30'), { current: 'c', next: null, minutesToNext: null, minutesLeft: 60, remaining: 1, done: 2 });
  assert.deepEqual(lib.getDayStatus([], '09:00'), { current: null, next: null, minutesToNext: null, minutesLeft: null, remaining: 0, done: 0 });
});

test('getRecentHistory lists the last classes, oldest first', () => {
  const sources = {
    entries: [weekly('monday', 0), weekly('wednesday', 2)],
    records: [mark('2026-12-02', 'present', 'wednesday'), mark('2026-12-07', 'absent', 'monday'), mark('2026-12-09', 'cancelled', 'wednesday')],
    events: { '2026-12-14': 'holiday', '2026-12-16': 'exam' },
    semester,
    now: at(MONDAY, '10:30'),
  };
  const history = (limit, changes) => lib.getRecentHistory('maths', { ...sources, ...changes }, limit).map(({ date, status }) => `${date.slice(-2)} ${status}`);
  assert.deepEqual(history(10), ['02 present', '07 absent', '09 cancelled', '14 holiday', '16 cancelled', '21 assumed']);
  assert.deepEqual(history(2), ['16 cancelled', '21 assumed']);
  assert.deepEqual(history(1, { now: at(MONDAY, '09:30') }), ['16 cancelled']);
  const markedEarly = [...sources.records, mark(MONDAY, 'present', 'monday')];
  assert.deepEqual(history(1, { now: at(MONDAY, '09:30'), records: markedEarly }), ['21 present']);
  assert.deepEqual(lib.getRecentHistory('maths', sources, 1), [{ date: MONDAY, entryId: 'monday', status: 'assumed' }]);
});

test('due dates and countdowns use calendar days', () => {
  const now = at(MONDAY, '10:00');
  const urgency = date => lib.getDueUrgency(date, now);
  assert.deepEqual(['2026-12-20', MONDAY, '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-28', '2026-12-29'].map(urgency),
    ['danger', 'danger', 'warning', 'warning', 'info', 'info', 'success']);
  assert.equal(lib.getRelativeTime(MONDAY, now), 'Today');
  assert.equal(lib.getRelativeTime('2026-12-22', now), 'Tomorrow');
  assert.equal(lib.getRelativeTime('2026-12-23', now), 'in 2 days');
  assert.equal(lib.getRelativeTime('2026-12-21T12:30:00', now), 'in 2h');
  assert.deepEqual(lib.getCountdown('2026-12-22', undefined, now), { days: 1, hours: 0, minutes: 0, isPast: false });
  assert.equal(lib.getCountdown(MONDAY, undefined, now).isPast, false);
  assert.equal(lib.getCountdown('2026-12-20', undefined, now).isPast, true);
  assert.deepEqual(lib.getCountdown('2026-12-22', '9:30', now), { days: 0, hours: 23, minutes: 30, isPast: false });
  assert.equal(lib.getCountdown(MONDAY, '09:00', now).isPast, true);
});

test('time ranges handle single-digit hours and midnight', () => {
  assert.equal(lib.isTimeInRange('9:00', '10:00', '09:30'), true);
  assert.equal(lib.isTimeInRange('23:00', '01:00', '00:30'), true);
  assert.equal(lib.isTimeInRange('23:00', '01:00', '01:00'), false);
  assert.equal(lib.isTimePast('9:00', '10:00'), true);
});

test('attendance below the target is critical however high it is', () => {
  const { getAttendanceStatus } = createLoader()('src/types/index.ts');
  assert.equal(getAttendanceStatus(86, 90), 'critical');
  assert.equal(getAttendanceStatus(96, 100), 'critical');
  assert.equal(getAttendanceStatus(96, 90), 'excellent');
  assert.equal(getAttendanceStatus(76, 75), 'at_risk');
});

test('typed class times keep AM and PM, and impossible times are rejected', () => {
  const time = createLoader()('src/features/timetable/utils/timeUtils.ts');
  assert.equal(time.handleTimeInputChange('09', '0'), '09:');
  assert.equal(time.handleTimeInputChange('2:30 PM', '2:30 P'), '2:30 PM');
  assert.equal(time.handleTimeInputChange('09', '09:'), '09');
  assert.equal(time.parseTimeInput('2:30 pm').getHours(), 14);
  assert.equal(time.parseTimeInput('2:30 Pm').getHours(), 14);
  assert.equal(time.parseTimeInput('25:00'), null);
  assert.equal(time.parseTimeInput('9:75'), null);
});

/** Fresh stores with in-memory storage. */
function loadStores() {
  const saved = new Map();
  const zustandStorage = {
    getItem: name => saved.get(name) ?? null,
    setItem: (name, value) => saved.set(name, value),
    removeItem: name => saved.delete(name),
  };
  const load = createLoader({
    './storage': { zustandStorage },
    '@/platform/aiDefaults': { aiDefaults: {} },
    '@/theme': { colorFromString: () => '#000000' },
  });
  const stores = load('src/stores/index.ts');
  stores.useProfileStore.getState().setProfile({ name: 'Asha', currentSemester: 3, ...semester });
  return stores;
}

const subject = (id, semesterId = '3') => ({ ...maths, id, semesterId });

test('bulk marking covers only the classes held on that date this semester', () => {
  const { useAttendanceStore, useSubjectStore, useTimetableStore } = loadStores();
  useSubjectStore.getState().loadSubjects([subject('maths'), subject('old', '2')]);
  useTimetableStore.getState().loadEntries([
    weekly('monday', 0), extra('other-monday', '2026-12-28'), extra('extra', MONDAY, '12:00', '13:00'), weekly('last-semester', 0, '09:00', '10:00', 'old'),
  ]);
  const marked = () => useAttendanceStore.getState().records.map(({ timetableEntryId, status }) => `${timetableEntryId} ${status}`);

  useAttendanceStore.getState().markBulkAttendance(MONDAY, 'present');
  assert.deepEqual(marked(), ['monday present', 'extra present']);
  useAttendanceStore.getState().markDayAsHoliday(MONDAY);
  assert.deepEqual(marked(), ['monday holiday', 'extra holiday']);
  assert.equal(useTimetableStore.getState().events[MONDAY], 'holiday');
  useAttendanceStore.getState().markDayAsExam(MONDAY);
  assert.deepEqual(marked(), ['monday cancelled', 'extra cancelled']);
  assert.equal(useTimetableStore.getState().events[MONDAY], 'exam');
  useAttendanceStore.getState().markBulkAttendance('2027-01-04', 'present'); // after the semester
  assert.equal(marked().length, 2);
  assert.deepEqual(ids(useTimetableStore.getState().getEntriesForDay(0)), ['monday', 'last-semester']);
});

test('marking a class updates its old record instead of adding a second one', () => {
  const { useAttendanceStore, useTimetableStore } = loadStores();
  useTimetableStore.getState().loadEntries([weekly('new-id', 0)]);
  useAttendanceStore.getState().loadRecords([mark(MONDAY, 'present', 'old-id', 'saved')]);
  useAttendanceStore.getState().markAttendance('maths', MONDAY, 'absent', 'new-id');
  const [record, ...others] = useAttendanceStore.getState().records;
  assert.equal(others.length, 0);
  assert.deepEqual([record.id, record.status, record.timetableEntryId], ['saved', 'absent', 'new-id']);
});

test('removing a subject recalculates its semester with the student\'s own pass mark', () => {
  const { useAcademicStore, useSettingsStore } = loadStores();
  const row = (id, totalMarks, gradePoint) => ({ id, name: id, code: '', credits: '4', totalMarks, gradePoint });
  const save = rows => useAcademicStore.getState().loadSemesters([{ id: 's', name: 'Semester 3', number: 3, isCurrent: true, sgpa: 7, totalCredits: 8, sgpaSubjects: rows }]);
  const saved = () => useAcademicStore.getState().semesters[0];

  useSettingsStore.getState().setPassingMarks(50);
  save([row('a', '80', '9'), row('b', '45', '4')]);
  useAcademicStore.getState().removeEntriesBySubject('a');
  assert.deepEqual([saved().sgpa, saved().totalCredits, saved().backlogCount, saved().backlogCredits], [4, 4, 1, 4]);

  save([row('a', '80', '9'), row('b', '', '')]);
  useAcademicStore.getState().removeEntriesBySubject('a');
  assert.equal(saved().sgpa, undefined);
  assert.equal(useAcademicStore.getState().getCGPA(), 0);
});

test('CGPA ignores semesters without a result, but keeps a real zero', () => {
  const { useAcademicStore } = loadStores();
  const cgpa = semesters => {
    useAcademicStore.getState().loadSemesters(semesters.map((data, i) => ({ id: `${i}`, name: '', number: i + 1, isCurrent: false, ...data })));
    return useAcademicStore.getState().getCGPA();
  };
  const blank = { id: 'x', name: 'X', code: '', credits: '4', totalMarks: '', gradePoint: '' };
  assert.equal(cgpa([{ sgpa: 8, totalCredits: 20 }, { totalCredits: 22 }]), 8);
  assert.equal(cgpa([{ sgpa: 8, totalCredits: 20 }, { sgpa: 0, totalCredits: 4, sgpaSubjects: [blank] }]), 8);
  assert.equal(cgpa([{ sgpa: 8, totalCredits: 20 }, { sgpa: 0, totalCredits: 20, sgpaSubjects: [{ ...blank, gradePoint: '0' }] }]), 4);
});
