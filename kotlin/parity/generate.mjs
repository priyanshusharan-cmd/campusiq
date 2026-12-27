// Runs the TypeScript app's own rules on generated data and saves the answers for ParityTest.kt.
// Gradle runs this before the tests: ./gradlew :core:jvmTest
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const file = resolve(process.argv[2] ?? join(here, '../core/build/parity/parity.json'));
process.chdir(join(here, '../..'));
const { createLoader } = await import('../../tests/support/loadTs.mjs');
const { askForms } = await import('./forms.mjs');
const { askAssistant } = await import('./assistant.mjs');

const load = createLoader();
const lib = load('src/lib/index.ts');
const engine = load('src/lib/gradingEngine.ts');
const { formatPercent } = load('src/lib/percent.ts');
const { formatMarks } = load('src/lib/assessments.ts');
const forecast = load('src/lib/forecast.ts');
const classTime = load('src/lib/classTime.ts');
const { sortByUrgency, describeOverall } = load('src/features/attendance/overview.ts');
const { getMonthlyTrend } = load('src/features/attendance/monthlyTrend.ts');
const { forecastRecovery, listUpcomingClasses } = load('src/features/attendance/recovery.ts');
const { answerSubject, describeWhatIf } = load('src/features/attendance/subjectAnswer.ts');
const { getDayMarks, listPastClasses, splitTheoryAndLab } = load('src/features/attendance/classHistory.ts');
const { getHeadline, getSkyMode, getSunPosition } = load('src/features/today/dayHeadline.ts');
const { getSubjectNeeds } = load('src/features/academics/subjectNeeds.ts');
const { planSemester } = load('src/features/academics/semesterPlan.ts');
const words = load('src/features/academics/gradeWords.ts');
const results = load('src/lib/semesterResults.ts');
const { summarizeScorecard } = load('src/lib/scorecardRows.ts');
const colors = load('src/theme/colors.ts');
const colorMath = load('src/theme/colorMath.ts');
const { generateShortName, DEFAULT_GRADE_SCHEME } = load('src/types/index.ts');
const { withSubjects } = createLoader({ './storage': { zustandStorage: { getItem: () => null, setItem() {}, removeItem() {} } }, '@/theme': colors })('src/stores/index.ts');

let seed = 20261227;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (min, max) => min + Math.floor(random() * (max - min + 1));
const pick = (list) => list[int(0, list.length - 1)];
const chance = (share) => random() < share;
const times = (count, make) => Array.from({ length: count }, (_, index) => make(index));
const two = (value) => String(value).padStart(2, '0');
/** JSON has no Infinity. ParityTest reads null as "no limit". */
const finite = (value) => (Number.isFinite(value) ? value : null);

const TARGETS = [0, 1, 33.3, 50, 66.67, 75, 80, 82.35, 85, 90, 99.9, 100];
const FIRST_DAY = new Date(2026, 7, 1);
const dayAt = (offset) => lib.toDateString(new Date(2026, 7, 1 + offset));

const numbers = times(1500, () => {
  const total = int(0, 90);
  const present = int(0, total);
  const target = pick(TARGETS);
  const value = pick([random() * 10, int(0, 1000) / 100, int(0, 200) / 20, random() * 100]);
  const verdict = lib.getSkipVerdict({ present, total, target });
  const outlook = { totalClasses: total, percentage: verdict.percentage, target, canMiss: verdict.canMiss, needToAttend: verdict.needToAttend };
  const answer = forecast.answerSkip(outlook, verdict.ifSkipped);
  return {
    present, total, target, value,
    kind: verdict.kind.toUpperCase(), canMiss: finite(verdict.canMiss), needToAttend: finite(verdict.needToAttend), percentage: verdict.percentage, ifSkipped: verdict.ifSkipped,
    weather: forecast.getWeather(outlook).toUpperCase(),
    texts: [answer.title, answer.detail, forecast.describeOutlook(outlook), forecast.describeOutlookBriefly(outlook), formatPercent(verdict.percentage, target), formatPercent(value, target), value.toFixed(1), value.toFixed(2), formatMarks(value), lib.formatEstimate(value), String(target)],
  };
});

const TIME_TEXTS = ['', '9', '09:05', '9:05', '12:00 AM', '12:30 pm', '02:30 PM', '1 pm', '23:59', '24:30', 'noon', ' 7:15 ', '7:5', '11:00PM', '00:00', '7.30'];
const clock = () => `${two(int(0, 23))}:${two(int(0, 11) * 5)}`;
const timeCases = times(400, (index) => {
  const time = TIME_TEXTS[index] ?? clock();
  const slot = { startTime: clock(), endTime: clock() };
  const hours = { startTime: clock(), endTime: clock() };
  const next = clock();
  const moved = classTime.moveStart(slot, next);
  const range = classTime.toMinuteRange(slot, hours);
  const now = new Date(2026, 11, int(1, 28), int(0, 23), int(0, 59));
  return {
    time, slot, hours, next, now: stamp(now),
    minutes: lib.timeToMinutes(time), text: lib.formatTime(time), short: lib.formatShortTime(time),
    range: [range.start, range.end], within: lib.isWithinHours(slot, hours), moved: [moved.startTime, moved.endTime],
    texts: [classTime.formatTimeRange(slot), classTime.formatShortTimeRange(slot), classTime.getCollegeDate(now, hours)],
  };
});

function stamp(date) {
  return `${lib.toDateString(date)}T${two(date.getHours())}:${two(date.getMinutes())}`;
}

const SUBJECT_IDS = ['maths', 'physics', 'labs'];
function makeTimetable() {
  return times(int(0, 9), (index) => {
    const start = int(14, 38) * 30;
    const length = pick([30, 60, 60, 90, 120]);
    const entry = {
      id: `c${index}`, subjectId: pick(SUBJECT_IDS), dayOfWeek: int(0, 6),
      startTime: classTime.toTimeText(start), endTime: classTime.toTimeText(start + (chance(0.05) ? 600 : length)),
      room: pick(['', 'Room 201', ' B2 ']), type: chance(0.3) ? 'lab' : 'lecture',
    };
    if (chance(0.2)) entry.date = dayAt(int(0, 160));
    else if (chance(0.15)) entry.startsOn = dayAt(int(0, 120));
    else if (chance(0.15)) entry.endsOn = dayAt(int(20, 140));
    return entry;
  });
}

const past = (item) => [item.key, item.date, item.status.toUpperCase(), item.type.toUpperCase(), item.entryId ?? null, item.recordId ?? null];
const counts = (item) => [item.present, item.absent, item.cancelled ?? null, item.holiday ?? null, item.assumed, item.percentage, item.target, finite(item.canMiss), finite(item.needToAttend)];
const answerOf = ({ title, detail }) => [title, detail];

const semesters = times(260, () => {
  const entries = makeTimetable();
  const now = new Date(FIRST_DAY.getFullYear(), FIRST_DAY.getMonth(), 1 + int(0, 170), int(0, 23), int(0, 59));
  const semester = chance(0.1) ? {} : { semesterStartDate: dayAt(int(0, 40)), ...(chance(0.8) ? { semesterEndDate: dayAt(int(90, 170)) } : {}) };
  const events = Object.fromEntries(times(int(0, 6), () => [dayAt(int(0, 170)), 'holiday']));
  const records = times(int(0, 30), (index) => {
    const entry = entries.length > 0 && chance(0.85) ? pick(entries) : null;
    // Marks mostly fall on real classes, and sometimes on none, or on a class that has since been removed.
    const day = int(0, 170);
    const onDay = entry && !entry.date ? day - ((lib.getDayOfWeek(dayAt(day)) - entry.dayOfWeek + 7) % 7) : day;
    const record = { id: `r${index}`, subjectId: entry?.subjectId ?? pick(SUBJECT_IDS), date: entry?.date ?? dayAt(Math.max(0, onDay)), status: pick(['present', 'absent', 'absent', 'cancelled', 'holiday']) };
    const link = pick([entry?.id, entry?.id, entry?.id, 'removed', undefined]);
    if (link) record.timetableEntryId = link;
    return record;
  });
  const subjects = SUBJECT_IDS.map((id) => ({ id, name: { maths: 'Mathematics', physics: 'Physics', labs: 'Chemistry' }[id], faculty: '', room: '', code: '', shortName: '', color: '#000000', type: 'theory', credits: 4, semesterId: '3', ...(chance(0.3) ? { attendanceTarget: pick(TARGETS) } : {}) }));
  const target = pick(TARGETS);
  const sources = { entries, records, events, semester, now };
  const attendance = subjects.map((subject) => lib.summarizeSubjectAttendance(subject, target, sources));
  const overall = lib.summarizeOverallAttendance(attendance, target);
  const today = lib.toDateString(now);
  const classes = withSubjects(lib.getClassesOnDate(entries, today, { semester, events }), subjects);
  const status = lib.getDayStatus(classes, `${two(now.getHours())}:${two(now.getMinutes())}`);
  const upcoming = times(7, (index) => lib.toDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() + index + 1)))
    .map((date) => ({ date, classes: withSubjects(lib.getClassesOnDate(entries, date, { semester, events }), subjects) }))
    .find((day) => day.classes.length > 0) ?? null;
  const sun = getSunPosition(classes, now);
  const plan = pick(['miss', 'attend']);
  const steps = int(1, 8);
  return {
    input: { entries, records, events, start: semester.semesterStartDate ?? null, end: semester.semesterEndDate ?? null, now: stamp(now), subjects, target, plan, steps },
    attendance: attendance.map(counts),
    overall: counts(overall),
    overallAnswer: answerOf(describeOverall(overall)),
    order: sortByUrgency(attendance).map((item) => item.subjectId),
    trend: getMonthlyTrend(subjects, target, sources).map(({ label, value }) => [label, value]),
    today: classes.map((entry) => entry.id),
    day: [status.current?.id ?? null, status.next?.id ?? null, status.minutesToNext, status.minutesLeft, status.remaining, status.done],
    headline: answerOf(getHeadline({ now, status, totalToday: classes.length, event: events[today], upcoming })),
    sky: getSkyMode(now).toUpperCase(),
    sun: sun && [sun.sun, ...sun.stops],
    pages: subjects.map((subject, index) => {
      const recovery = forecastRecovery(attendance[index], sources);
      const whatIf = describeWhatIf(attendance[index], plan, steps);
      const split = splitTheoryAndLab(subject, target, sources);
      const history = listPastClasses(subject.id, sources);
      return {
        past: history.map(past),
        marks: Object.fromEntries([...getDayMarks(history)].map(([date, mark]) => [date, mark.toUpperCase()])),
        recent: lib.getRecentHistory(subject.id, sources, 5).map(({ date, entryId, status: state }) => [date, entryId, state.toUpperCase()]),
        upcoming: listUpcomingClasses(subject.id, sources, 4).map(({ date, entry }) => [date, entry.id]),
        recovery: recovery && { reaches: recovery.reachesTarget, steps: recovery.steps.map((step) => [step.date, step.entryId, step.percentage, step.weather.toUpperCase()]) },
        answer: answerOf(answerSubject(attendance[index], recovery)),
        whatIf: [whatIf.weather.toUpperCase(), whatIf.title, whatIf.detail],
        split: split && [counts(split.theory), counts(split.lab)],
      };
    }),
  };
});

const settings = { cieCount: 3, cieBestOf: 2, cieMaxMarks: 20, aatEnabled: true, aatMaxMarks: 10, maxInternalMarks: 50, maxExternalMarks: 50, labCieCount: 3, labCieBestOf: 2, labCieMaxMarks: 10, labAatEnabled: true, labAatMaxMarks: 5, labComponentMarks: 25, labMaxInternalMarks: 50, labMaxExternalMarks: 50 };
const marksOf = (max) => (chance(0.5) ? undefined : pick([int(0, max), int(0, max * 2) / 2, max]));
const testOf = (id, weight, maxMarks = weight) => ({ id, name: id, type: 'standalone', maxMarks, weight, earnedMarks: marksOf(maxMarks) });
function makeSubject(index) {
  const base = { id: `s${index}`, name: `Subject ${index}`, code: pick(['', `CS${index}`]), faculty: '', room: '', shortName: '', color: '#000000', credits: pick([0, 1, 2, 3, 3, 4, 4, 1.5]), semesterId: '3', type: pick(['theory', 'theory', 'lab']) };
  if (chance(0.25)) return { ...base, cieMarks: times(int(0, 3), () => marksOf(20) ?? null), aatMarks: marksOf(10), ...(chance(0.3) ? { labInternalMarks: [marksOf(25) ?? null] } : {}) };
  const count = int(1, 4);
  const components = [
    { id: 'cie', name: 'CIE', type: 'grouped', maxMarks: 40, weight: 40, selectionRule: pick([`best_${int(1, 5)}`, 'all', undefined]), children: times(count, (test) => testOf(`cie${test}`, 20)) },
    ...(chance(0.6) ? [testOf('aat', 10)] : []),
    testOf('see', 50, pick([50, 100])),
  ];
  const targetMarks = chance(0.4) ? Object.fromEntries([['see', int(0, 60)], ...(chance(0.5) ? [['cie0', int(0, 25)]] : [])]) : undefined;
  return { ...base, components, targetMarks };
}
const basisOf = (basis) => (basis === 'none' ? null : basis.toUpperCase());

const grades = times(300, () => {
  const subjects = times(int(0, 5), makeSubject);
  const scheme = chance(0.8) ? DEFAULT_GRADE_SCHEME : { id: 'x', name: 'x', boundaries: [...DEFAULT_GRADE_SCHEME.boundaries].reverse().map((item) => ({ ...item, minMarks: item.minMarks === 0 ? 0 : item.minMarks - 5 })) };
  const useSettings = chance(0.7);
  const used = useSettings ? settings : undefined;
  const target = int(40, 100) / 10;
  const projection = lib.projectSgpa({ subjects, scheme, settings: used });
  const needs = subjects.map((subject) => getSubjectNeeds(subject, scheme, used));
  const planOf = (style) => {
    const plan = planSemester(needs, target, style);
    return { sgpa: plan.sgpa, share: plan.share, goals: plan.goals.map(({ needs: item, goal }) => [goal.grade.gradeLetter, goal.needed, words.describeGoal(item, goal).text]) };
  };
  const rows = subjects.map((subject) => ({ id: subject.id, name: subject.name, code: subject.code, credits: pick(['4', '3 credits', '', '1.5', 'x']), totalMarks: pick(['', '35', '80', '91.5']), gradePoint: pick(['', '0', '4', '9', '10']) }));
  const semester = { id: 'sem', name: 'Semester', number: 3, isCurrent: true, sgpa: pick([undefined, 0, 8.25]), totalCredits: pick([undefined, 0, 20]), sgpaSubjects: chance(0.7) ? rows.slice(0, int(0, rows.length)) : undefined, hiddenSgpaSubjects: chance(0.2) ? ['s0'] : undefined };
  const gradeEntries = chance(0.2) ? subjects.map((subject, index) => ({ id: `g${index}`, semesterId: 'sem', subjectId: subject.id, grade: 'A', gradePoint: int(0, 10), credits: subject.credits })) : [];
  const summary = summarizeScorecard(rows, 40);
  const result = results.getSemesterResult(semester, gradeEntries);
  return {
    input: { subjects, scheme, useSettings, target, rows, semester, gradeEntries },
    projection: [projection.value, projection.best, basisOf(projection.basis), projection.assessedSubjects, projection.includedSubjects, projection.totalSubjects],
    projectionTexts: [lib.formatProjectedSgpa(projection), words.describeProjection(projection)],
    needs: needs.map((item) => ({
      expected: item.expected && [item.expected.percent, item.expected.grade.gradeLetter, basisOf(item.expected.basis)],
      numbers: [item.secured, item.possible, item.open], lastTest: item.lastTest,
      options: item.options.map(({ grade, needed }) => [grade.gradeLetter, needed]), text: words.describeExpected(item).text,
    })),
    scores: subjects.map((subject) => {
      const components = engine.getSubjectComponents(subject, used);
      const bounds = engine.calculateSubjectBounds(components, {});
      return [bounds.floor, bounds.ceiling];
    }),
    plans: { EVEN: planOf('even'), FEWEST: planOf('fewest') },
    summary: [summary.sgpa ?? null, summary.totalCredits, summary.backlogCount, summary.backlogCredits],
    result: result && [result.sgpa, result.credits],
    rows: results.getScorecardRows(semester, gradeEntries, subjects).map((row) => [row.id, row.name, row.code, row.credits, row.totalMarks, row.gradePoint, row.gradeLetter ?? null]),
    finalSgpa: results.getFinalSgpa(semester, subjects) ?? null,
  };
});

const NAMES = ['', 'Maths', 'Operating Systems', 'Design and Analysis of Algorithms', 'the of', 'गणित', 'Lab 🧪 Work', '  Data   Structures  ', 'Élan'];
const hex = () => `#${int(0, 0xffffff).toString(16).padStart(6, '0')}`;
const looks = times(200, (index) => {
  const name = NAMES[index] ?? times(int(1, 4), () => pick(['Data', 'Theory', 'of', 'Networks', 'AI', 'and'])).join(' ');
  const [from, to] = [hex(), hex()];
  const amount = int(0, 10) / 10;
  return { name, short: generateShortName(name), color: colors.colorFromString(name), from, to, amount, mixed: colorMath.mix(from, to, amount), readableOn: colorMath.readableOn(from).toLowerCase(), readable: colorMath.ensureReadable(from, to, colors.lightColors.textPrimary).toLowerCase() };
});

const forms = askForms({ int, pick, chance, times, two, stamp, makeTimetable, makeSubject, semesters, grades, dayAt, settings, scheme: DEFAULT_GRADE_SCHEME });
const assistant = askAssistant({ int, pick, chance, times, two, stamp });
const output = { numbers, times: timeCases, semesters, grades, looks, ...forms, ...assistant };
writeFileSync(file, JSON.stringify(output));
console.log(Object.entries(output).map(([name, list]) => `${list.length} ${name}`).join(', '));
