// The assistant: questions, photos of timetables and proposed changes for the TypeScript app, answered on generated data for AssistantParityTest.kt.
import { BATCHES_GRID } from '../../tests/fixtures/batches-timetable.mjs';
import { BMSCE_GRID } from '../../tests/fixtures/bmsce-timetable.mjs';
import { createLoader } from '../../tests/support/loadTs.mjs';

const RealDate = Date;
/** Runs something as if it were this moment, because some rules look at the clock themselves. */
function at(now, run) {
  globalThis.Date = class extends RealDate {
    constructor(...values) { if (values.length > 0) super(...values); else super(now.getTime()); }
    static now() { return now.getTime(); }
  };
  try { return run(); } finally { globalThis.Date = RealDate; }
}
const plain = (value) => JSON.parse(JSON.stringify(value));

export function askAssistant({ int, pick, chance, times, two, stamp }) {
  const memory = { zustandStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
  const theme = createLoader();
  const load = createLoader({ './storage': memory, '@/theme': { ...theme('src/theme/colors.ts'), ...theme('src/theme/colorMath.ts') }, '@/components/ui': {}, '@/components/ui/Icon': {} });
  const { askOffline } = load('src/features/ai/offline/askOffline.ts');
  const { prepareOffline } = load('src/features/ai/offline/prepareOffline.ts');
  const { buildAcademicContext } = load('src/features/ai/services/contextBuilder.ts');
  const actions = load('src/features/ai/services/actionDraft.ts');
  const { actionSnapshot, applyAcademicActions } = load('src/features/ai/services/applyAcademicActions.ts');
  const { getChangePrompt } = load('src/features/ai/services/changePrompt.ts');
  const { getMarksheetPrompt } = load('src/features/ai/services/marksheetPrompt.ts');
  const prompts = load('src/features/ai/services/prompts.ts');
  const { buildAIConversation, readActionMessage, isRepetitiveReply } = load('src/features/ai/services/conversation.ts');
  const { parseAnswer, inlineParts } = load('src/features/ai/services/answerFormat.ts');
  const reviewProblems = load('src/features/ai/review/reviewProblems.ts');
  const { describeRow, describeProblem } = load('src/features/ai/review/reviewRows.ts');
  const { describeContents, describeSaved } = load('src/features/ai/review/reviewSections.ts');
  const { groupRows } = load('src/features/ai/review/rowGroups.ts');
  const { parseGrid, TIMETABLE_PROMPT } = load('src/features/ai/timetable/grid.ts');
  const { draftFromTimetable, keepBatch } = load('src/features/ai/timetable/importTimetable.ts');
  const { isTimetablePhoto, wantsEarlierTimetable } = load('src/features/ai/timetable/isTimetablePhoto.ts');
  const { getTitle } = load('src/features/ai/chats/savedChat.ts');
  const stores = load('src/stores/index.ts');

  const date = (day) => new Date(2026, 7, 1 + day);
  const dateText = (day) => { const value = date(day); return `${value.getFullYear()}-${two(value.getMonth() + 1)}-${two(value.getDate())}`; };
  const NAMES = [
    ['Computer Networks', '23CS5PCCON', 'CN'], ['Artificial Intelligence', '23CS5PCAIN', 'AI'], ['Database Systems', 'CS301', 'DBMS'], ['Database Lab', '', ''], ['Operating Systems', 'CS-401', 'OS'], ['Engineering Mathematics', '21MAT31', 'EM'],
    ['Environmental Studies', '23CV5HSEVS', 'EVS'], ['Research Methodology and IPR', '', 'RM'], ['Object Oriented Modelling', '23CS5PCOOM', 'OOM'], ['Physics', '', 'PHY'],
  ];

  function makeCollege() {
    const current = pick([1, 3, 5]);
    const chosen = [...NAMES].sort(() => (chance(0.5) ? 1 : -1)).slice(0, int(2, 6));
    const subjects = chosen.map(([name, code, shortName], index) => ({
      id: `s${index}`, name, code, shortName, credits: pick([0, 1, 3, 4, 4, 1.5]), semesterId: String(chance(0.85) ? current : 2), faculty: pick(['', 'Prof. Rao', 'Dr. Anitha S']), room: '', color: pick(['#3B82F6', '#112233', '#EF4444']), type: pick(['theory', 'lab']),
      ...(chance(0.2) ? { attendanceTarget: pick([75, 90]) } : {}), ...(chance(0.2) ? { description: 'Notes' } : {}), ...(chance(0.2) ? { icon: 'flask-outline' } : {}),
      ...(chance(0.4) ? { components: [{ id: 'i1', name: 'Test 1', type: 'standalone', maxMarks: 40, weight: 40, earnedMarks: pick([null, 20, 31.5, 40]) }, { id: 'f', name: 'Final Exam', type: 'standalone', maxMarks: 100, weight: 60, earnedMarks: pick([null, null, 71]) }] } : {}),
    }));
    const entries = [];
    times(int(0, 16), (index) => {
      const start = int(9, 16);
      const entry = { id: `c${index}`, subjectId: pick(subjects).id, dayOfWeek: int(0, 5), startTime: `${two(start)}:00`, endTime: `${two(start + pick([1, 1, 2]))}:00`, room: pick(['', '403', 'Lab 2', 'Room 201']), type: pick(['lecture', 'lecture', 'lab']) };
      if (chance(0.12)) { entry.date = dateText(int(60, 160)); entry.dayOfWeek = (new RealDate(`${entry.date}T12:00:00Z`).getUTCDay() + 6) % 7; }
      else if (chance(0.08)) entry.startsOn = dateText(int(20, 120));
      if (!entries.some((other) => other.dayOfWeek === entry.dayOfWeek && other.startTime < entry.endTime && entry.startTime < other.endTime)) entries.push(entry);
    });
    const events = Object.fromEntries(times(int(0, 5), () => [dateText(int(60, 170)), 'holiday']));
    const seen = new Set();
    const records = times(int(0, 30), (index) => {
      const entry = entries.length > 0 ? pick(entries) : null;
      if (!entry) return null;
      const day = int(30, 150);
      const on = entry.date ?? dateText(day - ((((date(day).getDay() + 6) % 7) - entry.dayOfWeek + 7) % 7));
      if (seen.has(on + entry.id)) return null;
      seen.add(on + entry.id);
      return { id: `r${index}`, subjectId: entry.subjectId, date: on, status: pick(['present', 'absent', 'absent', 'cancelled']), ...(chance(0.95) ? { timetableEntryId: entry.id } : {}) };
    }).filter(Boolean);
    const semesters = [1, 2, 3, 5].filter((number) => number === current || chance(0.5)).map((number) => {
      const semester = { id: `m${number}`, name: `Semester ${number}`, number, isCurrent: number === current };
      if (chance(0.5)) Object.assign(semester, { sgpa: int(500, 1000) / 100, totalCredits: int(15, 24) });
      if (chance(0.35)) semester.sgpaSubjects = subjects.slice(0, int(1, 3)).map(({ id, name, code }) => ({ id, name, code, credits: String(pick([3, 4])), totalMarks: '', gradePoint: String(pick(['', 7, 9])) }));
      if (chance(0.3)) Object.assign(semester, { startDate: dateText(0), endDate: dateText(120) });
      return semester;
    });
    const hours = pick([['08:00', '18:00'], ['09:00', '17:00'], ['09:00', '14:00']]);
    const profile = { id: 'p', name: 'Asha', enrollmentNumber: '', college: '', branch: 'CSE', currentSemester: current, ...(chance(0.85) ? { semesterStartDate: dateText(int(0, 30)), semesterEndDate: dateText(int(130, 175)) } : {}) };
    return {
      profile, subjects, timetable: entries, events, attendance: records, semesters,
      gradeEntries: chance(0.15) ? [{ id: 'g1', semesterId: semesters[0].id, subjectId: subjects[0].id, grade: 'A', gradePoint: 9, credits: 4 }] : [],
      settings: { attendanceTarget: pick([75, 80, 85]), collegeStartTime: hours[0], collegeEndTime: hours[1], targetCGPA: pick([0, 8.5]), passingMarks: 40 },
    };
  }

  function open(college) {
    const data = structuredClone(college);
    stores.useProfileStore.setState({ profile: data.profile });
    stores.useSettingsStore.setState({ ...stores.useSettingsStore.getInitialState(), ...data.settings });
    stores.useSubjectStore.setState({ subjects: data.subjects });
    stores.useTimetableStore.setState({ entries: data.timetable, events: data.events });
    stores.useAttendanceStore.setState({ records: data.attendance });
    stores.useAcademicStore.setState({ semesters: data.semesters, gradeEntries: data.gradeEntries });
    stores.useAssignmentStore.setState({ assignments: [] });
    stores.useExamStore.setState({ exams: [] });
  }

  const makeNow = () => { const value = date(int(40, 150)); value.setHours(int(6, 22), int(0, 59)); return value; };
  const nameOf = (college) => { const { name, code, shortName } = pick(college.subjects); return pick([name, name.toLowerCase(), code || name, shortName || name, shortName.toLowerCase() || name, name.split(' ')[0]]); };
  const DAY = ['today', 'tomorrow', 'yesterday', 'on friday', 'next monday', 'last tuesday', 'on 12 october', 'nov 3', '5/11', 'day after tomorrow', 'this week', 'next week', 'sunday', 'on 1st dec'];
  const QUESTIONS = [
    (c) => `How many ${nameOf(c)} classes can I skip?`, () => 'What classes do I have tomorrow?', () => 'When is my next lab?', () => 'whats next', (c) => `when is ${nameOf(c)}`, () => `do i have college ${pick(DAY)}`, () => `classes ${pick(DAY)}`,
    () => `last class ${pick(DAY)}`, () => `first class ${pick(DAY)}`, () => 'Am I free on Friday afternoon?', () => `am i free ${pick(DAY)}`, () => `am i free at ${int(1, 12)}${pick(['', ' pm', ':30', ' am'])} tomorrow`, () => 'Which subject is worst?', () => 'my best subject',
    () => `which subjects are below ${int(60, 95)}%`, (c) => `If I miss ${pick([1, 2, 3, 'five'])} ${nameOf(c)} classes, what happens?`, (c) => `if i attend the next ${int(1, 9)} ${nameOf(c)} classes`, (c) => `how many ${nameOf(c)} classes for ${int(60, 99)}%?`,
    () => `Can I skip ${pick(DAY)}?`, () => `can i bunk ${pick(['morning', 'afternoon'])} classes ${pick(DAY)}`, () => 'Can I skip for a week?', () => 'can I skip the next 3 days', () => 'should i go tomorrow', (c) => `should i attend ${nameOf(c)}`, () => 'what is my target',
    (c) => `did i miss ${nameOf(c)} ${pick(DAY)}`, (c) => `how many ${nameOf(c)} classes have i missed`, () => `What do I need for an ${int(50, 99) / 10} SGPA?`, () => `Can I reach a ${int(6, 10)} CGPA?`, () => 'what sgpa do i need for 8 cgpa', (c) => `What do I need for an A in ${nameOf(c)}?`,
    (c) => `marks for B in ${nameOf(c)}`, () => 'what do i need to pass', () => 'how many credits do I have', (c) => `credits of ${nameOf(c)}`, (c) => `attendence in ${nameOf(c)}`, () => 'shedule tommorow', (c) => `who teaches ${nameOf(c)}`, () => 'who are my teachers', () => 'my attendance',
    () => 'what are my grades', (c) => `grades in ${nameOf(c)}`, () => 'which subject should I study', () => 'holidays', () => `is ${pick(['12 october', '3 nov', 'friday'])} a holiday`, () => 'when does the semester end', () => 'my subjects', (c) => nameOf(c), (c) => `tell me about ${nameOf(c)}`,
    (c) => `where is ${nameOf(c)}`, () => 'where is my next class', () => 'hi', () => 'thanks', () => 'what can you do', () => 'explain deadlocks', () => 'write a poem', () => 'purple', () => 'what was my last class', () => 'my timetable', () => 'labs this week', () => 'what do I have at 11:00',
    () => 'time left', (c) => `is ${nameOf(c)} safe`, (c) => `${nameOf(c)} and ${nameOf(c)} attendance`, () => 'attendance percentage of all subjects', () => 'cgpa', () => 'how was my result',
  ];
  const FOLLOW = [() => 'and on friday?', () => 'and tomorrow?', (c) => `what about ${nameOf(c)}?`, () => 'can I skip it?', () => 'and for S?', () => 'what about 5', () => 'and the day after?', () => 'and for 90%?', () => 'then 9 sgpa', () => 'who teaches it'];
  const REQUESTS = [
    (c) => `I missed ${nameOf(c)} ${pick(DAY)}`, () => `Mark all classes ${pick(DAY)} as attended`, (c) => `cancel ${nameOf(c)} on friday`, () => 'mark me present tomorrow', () => 'add physics', (c) => `remove the mark of ${nameOf(c)} ${pick(DAY)}`, () => `${pick(['Friday', '12 oct', 'Tomorrow'])} is a holiday`,
    () => 'remove the holiday on 12 oct', () => 'holiday', () => `i skipped my classes ${pick(DAY)}`, (c) => `i will skip ${nameOf(c)} next friday`, () => 'I was absent today',
  ];

  const colleges = times(220, () => {
    const college = makeCollege();
    open(college);
    const now = makeNow();
    const chats = times(24, () => {
      const earlier = chance(0.3) ? times(int(1, 3), () => pick(QUESTIONS)(college)) : [];
      const question = (earlier.length > 0 ? pick(FOLLOW) : pick(QUESTIONS))(college);
      const { reply, isUnderstood } = at(now, () => askOffline(question, earlier, now));
      return { question, earlier, answer: [reply, isUnderstood] };
    });
    const requests = times(8, () => {
      const request = pick(REQUESTS)(college);
      const { message, attendance = [], attendanceRanges = [], changes = [] } = at(now, () => prepareOffline(request, now));
      return { request, draft: [message, attendance.map(Object.values).length, ...attendance.map((row) => [row.subject, row.date, row.start, row.status]), ...attendanceRanges.map((row) => [row.subject, row.from, row.to, row.start, row.status]), ...changes.map((row) => [row.target, row.id, row.operation, row.field, row.value])] };
    });
    return { college, now: stamp(now), chats, requests, context: plain(at(now, () => buildAcademicContext(now))) };
  });

  // Proposals: some right, some broken, the way models write them.
  const TIMES = ['09:00', '10:00', '11:00', '12:00', '13:00', '15:00', '9:00 AM', '1.30 PM', '02:00', ''];
  const row = (values) => values;
  const makeDraft = (college) => {
    const subject = () => (chance(0.85) ? nameOf(college) : pick(['Quantum Physics', 'CN LAB', 'lunch', 'Yoga', 'AI LAB (B1)', 'OOM Practical']));
    const some = (share, make) => (chance(share) ? times(int(1, 3), make) : []);
    const on = () => pick([dateText(int(40, 170)), dateText(int(40, 170)), '2026-13-01', '']);
    return {
      message: pick(['Here you go.', '']), semester: pick([null, null, college.profile.currentSemester, 2]),
      reportedSgpa: chance(0.1) ? 8.2 : null, reportedCredits: chance(0.3) ? 20 : null,
      timeColumns: chance(0.2) ? [{ start: '9:00', end: '10:00' }, { start: '10:00', end: '11:00' }, { start: '12:00', end: '1:00' }, { start: '1:30', end: '2:30' }] : [],
      subjects: some(0.4, () => row({
        id: chance(0.15) ? pick([...college.subjects.map(({ id }) => id), 'unknown']) : '', name: pick([subject(), 'Machine Learning', 'Graph Theory']), code: pick(['', '', 'ML01', '23CS5PCCON']), faculty: pick(['', 'Prof. New']), description: '', room: '', shortName: pick(['', 'ML']),
        type: pick(['', 'theory', 'lab', 'Theory + Practical']), color: chance(0.03) ? 'red' : pick(['', '#00FF00']), icon: chance(0.03) ? 'Bad Icon' : pick(['', 'book-outline']), credits: pick([null, 3, '4', 99]), typeEvidence: pick(['', '', 'CN LAB', 'theory only']),
      })),
      classes: some(0.5, () => row({ subject: subject(), sourceLabel: pick(['', '', 'CN LAB [2]', 'OOM LAB (B1)', 'AI']), day: chance(0.06) ? pick([null, 9]) : pick([0, 1, 2, 3, 4, 'Friday']), date: chance(0.2) ? on() : '', ...(chance(0.7) ? pick([{ start: '07:00', end: '08:00' }, { start: '16:00', end: '16:30' }, { start: '17:00', end: '18:00' }, { start: '12:00', end: '1:00' }]) : { start: pick(TIMES), end: pick(TIMES) }), room: pick(['', '403']), color: chance(0.03) ? '12' : pick(['', '#ABCDEF']), type: pick(['', 'lecture', 'lab']), batch: pick(['', '', '', 'B1', 'B2']) })),
      results: some(0.25, () => row({ code: pick(['', '', '23CS5PCAIN']), subject: chance(0.05) ? '' : subject(), credits: pick([4, null, 4, 0, 3]), marks: pick([null, 78, 45.5, 120]), maxMarks: pick([null, 100, 100, 50]), grade: pick(['', 'A', 'b', 'PP']), gradePoint: pick([null, 8, 10]) })),
      attendance: some(0.3, () => row({ subject: subject(), date: on(), start: pick(['', '', '09:00', '10:00']), note: pick(['', 'Was ill']), status: pick(['present', 'absent', 'cancelled']) })),
      attendanceRanges: some(0.25, () => { const from = int(40, 160); return row({ subject: pick(['', subject()]), from: dateText(from), to: dateText(from + pick([0, 3, 10, -1])), start: pick(['', '', '09:00', '9']), day: pick([null, null, 0, 2]), status: pick(['present', 'absent', 'cancelled', 'unmarked']) }); }),
      changes: some(0.45, () => {
        const target = pick(['class', 'class', 'subject', 'subject', 'profile', 'settings', 'calendar']);
        const isDelete = chance(target === 'profile' ? 0.05 : 0.2);
        const fields = {
          class: [['dayOfWeek', pick(['1', '3', '8'])], ['startTime', pick(['08:00', '15:00'])], ['endTime', '17:00'], ['room', 'New Room'], ['type', pick(['lab', 'theory'])], ['date', dateText(100)], ['color', '#112233']],
          subject: [['name', pick(['Networks', 'Data'])], ['code', pick(['X1', '23CS5'])], ['faculty', 'Prof. Changed'], ['credits', pick(['3', 'x', '31'])], ['type', 'lab'], ['attendanceTarget', '80'], ['room', '12'], ['color', '#445566'], ['mood', 'z']],
          profile: [['name', pick(['Ravi', ' '])], ['currentSemester', pick(['4', '5', '0'])], ['semesterEndDate', pick([dateText(150), 'soon'])], ['totalCredits', '160'], ['email', 'a']],
          settings: [['theme', pick(['dark', 'blue'])], ['attendanceTarget', '80'], ['collegeStartTime', '07:30'], ['collegeEndTime', pick(['20:00', '07:30'])], ['hapticFeedback', pick(['false', 'no'])], ['targetCGPA', '9.1'], ['weekStartsOn', '1'], ['aiProviders', 'x']],
          calendar: [['type', pick(['holiday', 'holiday', 'exam'])]],
        };
        const ids = { class: () => pick([...college.timetable.map(({ id }) => id), 'gone']), subject: () => pick([...college.subjects.map(({ id }) => id), nameOf(college)]), profile: () => '', settings: () => '', calendar: () => pick([dateText(int(60, 160)), ...Object.keys(college.events)]) };
        const [field, value] = pick(fields[target]);
        return { target, id: ids[target](), operation: isDelete ? 'delete' : 'update', field: isDelete ? '' : field, value: isDelete ? '' : value };
      }),
    };
  };
  const UPPER = { subjects: 'SUBJECTS', classes: 'CLASSES', results: 'RESULTS', attendance: 'ATTENDANCE', attendanceRanges: 'ATTENDANCE_RANGES', changes: 'CHANGES' };
  const tuples = () => {
    const { subjects, entries, records, semesters, gradeEntries, events, profile, preferences } = actionSnapshot();
    const or = (value) => (value === '' || value === undefined ? null : value);
    return {
      subjects: subjects.map((s) => [s.id, s.name, s.code, s.shortName, s.credits, s.type.toUpperCase(), s.faculty, or(s.description), or(s.room), s.color, or(s.icon), s.semesterId, s.attendanceTarget ?? null]),
      timetable: entries.map((e) => [e.id, e.subjectId, e.dayOfWeek, or(e.date), or(e.startsOn), or(e.endsOn), e.startTime, e.endTime, e.room, e.type.toUpperCase(), or(e.color)]),
      attendance: records.map((r) => [r.id, r.subjectId, r.date, r.status.toUpperCase(), or(r.timetableEntryId), or(r.note)]),
      semesters: semesters.map((s) => [s.id, s.number, s.name, s.isCurrent, or(s.startDate), or(s.endDate), s.sgpa ?? null, s.totalCredits ?? null, s.backlogCount ?? null, (s.sgpaSubjects ?? []).map((r) => [r.id, r.name, r.code, r.credits, r.totalMarks, r.gradePoint, or(r.gradeLetter)])]),
      grades: gradeEntries.map((g) => g.id), events: Object.keys(events).sort(),
      profile: [profile.name, profile.currentSemester, or(profile.semesterStartDate), or(profile.semesterEndDate), profile.totalCredits ?? null],
      settings: [preferences.theme.toUpperCase(), preferences.attendanceTarget, preferences.collegeStartTime, preferences.collegeEndTime, preferences.hapticFeedback, preferences.targetCGPA, preferences.weekStartsOn],
    };
  };
  const drafts = times(1600, (index) => {
    const { college, now: nowText } = colleges[index % colleges.length];
    const now = new RealDate(nowText);
    open(college);
    let made = makeDraft(college);
    while (actions.actionCount(actions.parseActionDraft(JSON.stringify(made))) === 0) made = makeDraft(college);
    const raw = JSON.stringify(made);
    const semester = chance(0.93) ? college.profile.currentSemester : 2;
    const [replaceWeekly, replaceDated] = [chance(0.25), chance(0.3)];
    return at(now, () => {
      const parsed = actions.parseActionDraft(raw);
      const snapshot = actionSnapshot();
      const cleaned = actions.cleanTimetableProposal(parsed);
      const request = pick(['add these', 'add my subjects', 'import courses and timetable', 'update only the subjects']);
      const review = actions.constrainSubjectImport(request, actions.subjectActionsForReview(cleaned, snapshot, semester));
      const options = { semester, replaceWeekly, replaceDated };
      const problems = reviewProblems.findProblems(review, snapshot, options);
      const confirmed = reviewProblems.getOpenLabMatches(review).reduce(reviewProblems.confirmLabMatch, review);
      const batches = reviewProblems.getOpenBatches(review);
      const final = batches.length > 0 ? { ...confirmed, classes: keepBatch(confirmed.classes, batches[0]) } : confirmed;
      let saved;
      try { saved = { summary: applyAcademicActions(final, semester, replaceWeekly, undefined, replaceDated), data: tuples() }; } catch (error) { saved = { summary: `! ${error.message}`, data: null }; }
      const rows = groupRows(review).flatMap(({ title, section, rows: list }) => list.map((item) => { const text = describeRow(review, section, item, snapshot); return [title, UPPER[section], item, text.title, text.note]; }));
      return {
        college: index % colleges.length, raw, semester, replaceWeekly, replaceDated, request,
        review: { subjects: plain(review.subjects), classes: plain(review.classes), changes: plain(review.changes) },
        problems: problems.map((item) => [UPPER[item.section], item.index, item.message, item.short, describeProblem(review, item)]),
        texts: [describeContents(review), describeSaved(review, semester), reviewProblems.dependsOnSemester(review), ...batches],
        labs: reviewProblems.getOpenLabMatches(review).map(({ label, subject, count }) => [label, subject, count]),
        rows, summary: saved.summary, data: plain(saved.data),
      };
    });
  });

  // Photos of timetables, copied with the mistakes models make.
  const CELLS = ['', '', '>', '^', 'CN', 'AI [403]', 'CN LAB [LAB-SH] (B1-RKM, B2-PN)', 'CN LAB (B1) / AI LAB (B2)', 'LUNCH BREAK', 'B R E A K', 'Seminar', 'DBMS (Room 201)', 'Maths - T', 'EVS LH-3', 'B1: OS LAB, B2: CN LAB', '<PE>', 'AI/ML', 'x', 'Library', 'OOM (L)', 'Physics (101)', 'TFC'];
  const HEADERS = ['8.00-8.55', '9:00 AM - 10:00 AM', '9-10', '1', '2', '10:00', '12:10-01:05', '0900-0950', '2 to 3', '4:45 - 5:40 PM', '25:00', 'Period 3', '11.15 – 12.10', ''];
  const COURSES = ['Computer Networks 3-0-1 [23CS5PCCON]', 'CN | Computer Networks | 23CS5PCCON | 4', '23CS5PCAIN Artificial Intelligence 4', 'PE 3-0-0 [23CS5PE XXX]', 'Mathematics 3', 'Operating Systems (OS) 4', 'Environmental Studies 1-0-0 [23CV5HSEVS]', 'AE 0-0-1', ' - ', 'DBMS | 3', 'Theoretical Foundations of Computations 4 [23CS5PCTFC]'];
  const LABELS = ['MON', 'Tuesday', 'W', 'TH', 'F r i', 'Sat', '', '^', 'Time', 'SUN'];
  const grids = times(500, (index) => {
    const { college } = colleges[index % colleges.length];
    let grid = structuredClone(pick([BMSCE_GRID, BATCHES_GRID]));
    if (index > 1 && chance(0.5)) {
      grid.rows.forEach((item) => { item.cells = item.cells.map((cell) => (chance(0.12) ? pick(CELLS) : cell)); if (chance(0.15)) item.cells.pop(); if (chance(0.1)) item.cells.push('CN'); });
      grid.header = grid.header.map((text) => (chance(0.12) ? pick(HEADERS) : text));
      grid.courses = grid.courses.filter(() => chance(0.8)).concat(times(int(0, 2), () => ({ text: pick(COURSES), faculty: pick(['', 'Prof. X Y', 'Co-ordinator: Z', '-']) })));
    } else if (index > 1) {
      const width = int(2, 7);
      grid = { semester: pick([null, 5, '3', 99]), header: times(width, () => pick(HEADERS)), rows: times(int(1, 6), () => ({ label: pick(LABELS), cells: times(width + pick([0, 0, 1, -1]), () => pick(CELLS)) })), courses: times(int(0, 5), () => ({ text: pick(COURSES), faculty: '' })) };
      if (chance(0.3)) grid = { ...grid, header: grid.rows.map(({ label }) => label), rows: grid.header.map((label, column) => ({ label, cells: grid.rows.map(({ cells }) => cells[column] ?? '') })) };
    }
    const raw = `${pick(['', 'Sure! '])}${JSON.stringify(grid)}`;
    const request = pick(['add this', "I'm in batch B2", 'import, batch 1']);
    const current = college.profile.currentSemester;
    const saved = college.subjects.filter(({ semesterId }) => semesterId === String(current));
    let draft;
    try { draft = plain(draftFromTimetable(parseGrid(raw), { request, semester: current, saved, collegeHours: { startTime: college.settings.collegeStartTime, endTime: college.settings.collegeEndTime } })); } catch (error) { draft = { error: error.message }; }
    const text = draft.error ? [draft.error] : [draft.message, draft.semester, ...draft.notes];
    return {
      college: index % colleges.length, raw, request, text,
      subjects: (draft.subjects ?? []).map((s) => [s.name, s.code, s.faculty, s.credits, s.shortName, s.type, s.typeEvidence]), classes: (draft.classes ?? []).map((c) => [c.subject, c.day, c.start, c.end, c.room, c.batch ?? '', c.type, c.sourceLabel, c.mappingConfirmed]),
      changes: (draft.changes ?? []).map((c) => [c.field, c.value]),
    };
  });

  const PHRASES = [
    'What is my schedule tomorrow?', 'How do I add a subject', 'Make a study plan for my exam', 'Add Physics and Chemistry', 'please delete that one', "I'd like to move Monday's lab to Friday", 'Okay, save them', 'I missed CN today', 'Friday is a holiday', 'read it again', 'some classes are missing',
    'add these classes', 'import my marksheet', 'put that timetable in my app', 'add my exams from this photo', 'Schedule for tomorrow', 'turn on reminders', 'cancel the lab on friday', 'What are the marks?', 'now add them all', 'make it shorter', 'set my target to 80', 'can you add 3 classes on monday', 'scan it once more',
  ];
  const PIECES = ['# Title', 'Some **bold** and *thin* text', '- one', '2) two `code`', '> quote', '', '| A | B |', '|---|:--:|', '| 1 | `a|b` | 3 |', '| x \\| y |', '```', 'let x = 1', '__loud__ words', 'A $\\rightarrow$ B', '`$\\to$` stays', 'plain | bar', '* star item', '###### Deep ##', '$ \\leftrightarrow $'];
  const texts = times(500, (index) => {
    const [first, second] = [PHRASES[index] ?? `${pick(PHRASES)} ${pick(PHRASES)}`, pick(PHRASES)];
    const answer = times(int(1, 9), () => pick(PIECES)).join(pick(['\n', '\n', '\r\n']));
    // The TypeScript app cuts a letter off text that only starts like italic or code. The Kotlin app keeps it.
    const line = times(int(1, 5), () => pick(PIECES.filter((piece) => !/^[*`]/.test(piece) && !piece.includes('`$') && !piece.includes('`a')))).join(' ');
    const loop = `${pick(['Well, ', ''])}${`${times(int(1, 9), () => pick(['go', 'on', 'and', '7', 'the', 'class'])).join(' ')} `.repeat(int(3, 60))}`;
    const history = times(int(0, 16), (turn) => ({ role: turn % 2 ? 'assistant' : 'user', content: pick(PHRASES).repeat(pick([1, 1, 20, 200])), ...(turn % 2 === 0 && chance(0.15) ? { image: { data: `photo${turn}`, mimeType: 'image/png' } } : {}), ...(chance(0.1) ? { failed: true } : {}) }));
    const message = `{"message": "${pick(['Hi \\"you\\"', 'a\\nb', 'caf\\u00e9 now', 'cut \\u00', 'end\\'])}${pick(['', '", "x": 1}'])}`;
    const photo = chance(0.2) ? { data: 'new', mimeType: 'image/png' } : undefined;
    return {
      first, second, answer, line, loop, message, history: history.map(({ role, content, image, failed }) => ({ isUser: role === 'user', content, image: image?.data ?? null, failed: failed === true })), photo: photo?.data ?? null,
      intents: [actions.isActionRequest(first), isTimetablePhoto(first), wantsEarlierTimetable(first, second)], repeats: isRepetitiveReply(loop), read: readActionMessage(message), title: getTitle([{ role: 'user', content: `${first} ${second}` }]),
      blocks: parseAnswer(answer).map((block) => [block.kind, block.marker ?? null, block.text ?? null, block.headers ?? null, block.rows ?? null]), inline: inlineParts(line).map((part) => [part.text, part.style.toUpperCase()]),
      turns: buildAIConversation(history, first, photo).map((turn) => [turn.role === 'user', turn.content, turn.image?.data ?? null]),
    };
  });

  const prompt = {
    timetable: TIMETABLE_PROMPT,
    question: prompts.getQuestionPrompt({ query: 'Q', context: '{}', hasImage: false }), photo: prompts.getQuestionPrompt({ query: 'Q', context: '{}', hasImage: true }),
    change: prompts.getChangeRequestPrompt({ query: 'Q', context: '{}' }, 'DO'), extraction: prompts.getExtractionPrompt('Q', 'DO'),
    edits: getChangePrompt({ today: '2026-12-24', weekday: 3, semester: 5, savedState: '{}' }),
    marksheet: getMarksheetPrompt({ semesters: [], pendingResults: [], schema: 'SCHEMA' }), schema: plain(actions.academicActionSchema), marksheetSchema: plain(actions.marksheetActionSchema),
  };
  return { colleges, drafts, grids, texts, prompts: [prompt] };
}
