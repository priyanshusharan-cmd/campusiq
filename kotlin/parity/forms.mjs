// Forms, files and reports: more questions for the TypeScript app, answered on generated data for FormParityTest.kt.
import { createLoader } from '../../tests/support/loadTs.mjs';

export function askForms({ int, pick, chance, times, two, stamp, makeTimetable, makeSubject, semesters, grades, dayAt, settings, scheme }) {
  const theme = createLoader();
  const memory = { zustandStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
  const mocks = {
    './storage': memory,
    '@/theme': { ...theme('src/theme/colors.ts'), ...theme('src/theme/colorMath.ts') },
    '@/platform/print': {}, '@/platform/sharing': {}, '@/platform/fileSystem': {}, '@/platform/pickTextFile': {}, '@/platform/router': {}, '@/components/ui': { showToast() {}, statusLooks: Object.fromEntries(['present:Attended', 'absent:Missed', 'cancelled:Cancelled', 'holiday:Holiday'].map((item) => item.split(':')).map(([id, label]) => [id, { label }])) },
  };
  const load = createLoader(mocks);
  const lib = load('src/lib/index.ts');
  const marks = load('src/features/timetable/dayMarks.ts');
  const schedule = load('src/features/timetable/daySchedule.ts');
  const layout = load('src/features/timetable/timelineLayout.ts');
  const { getShortLabels } = load('src/features/timetable/subjectLabels.ts');
  const { withSubjects } = load('src/stores/index.ts');
  const form = load('src/features/classes/classForm.ts');
  const list = load('src/features/classes/classList.ts');
  const { planClassChange, changesPastWeeks } = load('src/features/classes/classChange.ts');
  const profile = load('src/features/profile/profileForm.ts');
  const rules = load('src/features/grading/markingRules.ts');
  const scale = load('src/features/grading/gradeScale.ts');
  const migration = load('src/features/grading/schemeMigration.ts');
  const cards = load('src/features/academics/scorecardDraft.ts');
  const marksDraft = load('src/features/academics/marksDraft.ts');
  const { getResultGrade, describeResult, describeCourse } = load('src/features/academics/resultGrade.ts');
  const { getSgpaEffect } = load('src/features/academics/sgpaEffect.ts');
  const { getBarKey } = load('src/features/academics/barKey.ts');
  const { getSubjectNeeds } = load('src/features/academics/subjectNeeds.ts');
  const { buildPerformanceReport } = load('src/features/academics/performanceReport.ts');
  const { buildAnalyticsReport, combineReports } = load('src/features/analytics/analyticsReport.ts');
  const { renderReport } = load('src/lib/pdfGenerator.ts');
  const { sortByExpected } = load('src/features/academics/gradeWords.ts').sortByExpected ? load('src/features/academics/gradeWords.ts') : load('src/features/academics/subjectNeeds.ts');
  const { sortByUrgency } = load('src/features/attendance/overview.ts');
  const { planClassReminders } = load('src/utils/reminderPlan.ts');
  const { parseTransferFile } = load('src/features/transfer/transferFile.ts');
  const buildFile = load('src/features/transfer/buildFile.ts');
  const { parseBackup } = load('src/features/settings/data/backupFile.ts');
  const { getSubjectIcon } = load('src/utils/subjectTheme.ts');
  const { findOwnBranch, toImportedSubjects } = load('src/features/subjects/presetImport.ts');
  const { bmsce } = load('src/features/subjects/presets/bmsce.ts');
  const subjectForm = load('src/features/subjects/subjectForm.ts');
  const { describeSubjectData, describeSubject } = load('src/lib/subjectData.ts');

  const squash = (html) => html.replace(/\s+/g, ' ');
  const upper = (value) => (value ? value.toUpperCase() : null);
  const HOURS = [{ startTime: '08:00', endTime: '18:00' }, { startTime: '18:00', endTime: '02:00' }, { startTime: '09:30', endTime: '16:45' }];

  const days = semesters.map(({ input }) => {
    const { entries, records, events, subjects } = input;
    const now = new Date(input.now);
    const collegeHours = pick(HOURS);
    const semester = { ...(input.start ? { semesterStartDate: input.start } : {}), ...(input.end ? { semesterEndDate: input.end } : {}) };
    const sources = { subjectIds: new Set(subjects.map(({ id }) => id)), entries, records, events, semester };
    const attendance = subjects.map((subject) => lib.summarizeSubjectAttendance(subject, input.target, { entries, records, events, semester, now }));
    const dates = [lib.toDateString(now), ...times(5, () => dayAt(int(0, 170)))];
    const minutesBefore = pick([5, 10, 15, 60]);
    return {
      collegeHours, dates, minutesBefore,
      marks: Object.fromEntries(Object.entries(marks.getDayMarks(sources, now)).map(([date, mark]) => [date, upper(mark)])),
      labels: Object.fromEntries(getShortLabels(subjects.map((subject, index) => ({ ...subject, shortName: index < 2 ? 'DS' : 'CN', code: `C${index}` })))),
      days: dates.map((date) => {
        const day = marks.summarizeDay(date, sources);
        const plan = schedule.getDaySchedule(date, { entries, records, events, semester, attendance, collegeHours, now, addSubjects: (items) => withSubjects(items, subjects) });
        const slots = plan.classes.map(({ entry }) => entry);
        const { window, now: line } = layout.getTimelineSpan(slots, collegeHours, chance(0.7) ? now : null);
        const placed = layout.placeClasses(slots, (item) => item, collegeHours);
        const gaps = layout.getGaps(placed, window);
        return {
          usesNow: line !== null,
          text: [marks.describeDay(day, date < lib.toDateString(now)), upper(marks.getDayStatus(day)), ...marks.getDayChoices(day, date, now).map(upper)],
          plan: [plan.isToday, plan.isInSemester, upper(plan.event), ...plan.classes.map((item) => [item.entry.id, upper(item.moment), upper(item.status), schedule.describeClassState(item, plan.isToday), schedule.describeClassNote(item)])],
          window: [window.start, window.end], line,
          placed: placed.map((item) => [item.item.id, item.start, item.end, item.lane, item.lanes]),
          height: layout.getHourHeight(placed), hours: layout.getHourMarks(window),
          gaps: gaps.map(({ start, end }) => [start, end]), slots: gaps.flatMap(layout.splitIntoSlots).map(({ start, end }) => [start, end]),
          light: [0, 7, 13, 26, 40].map((step) => layout.getDaylight(step * 61)),
        };
      }),
      reminders: planClassReminders({ entries, events, attendance: records, subjects, semester, minutesBefore, now }).map((item) => [
        item.entryId, stamp(item.at), `${item.subjectName} in ${minutesBefore} minutes`, `Your ${item.type === 'lab' ? 'lab' : 'class'} is about to start${item.room ? ` in ${item.room}` : ''}.`,
      ]),
    };
  });

  const clock = () => `${two(int(7, 20))}:${two(int(0, 3) * 15)}`;
  const entryOf = ({ id, startsOn, endsOn, ...entry }) => [entry.subjectId, entry.dayOfWeek, entry.date ?? null, startsOn ?? null, endsOn ?? null, entry.startTime, entry.endTime, entry.room, upper(entry.type), entry.color ?? null];
  const SUBJECTS = ['maths', 'physics', 'labs'].map((id, index) => ({ id, name: ['Mathematics', 'Physics', 'Chemistry'][index], code: ['', 'PH1', 'CH2'][index], faculty: ['', 'Dr Rao', ''][index], color: '#112233', type: 'theory', credits: 3 }));
  const classForms = times(600, () => {
    const entries = makeTimetable();
    const now = new Date(2026, 7, 1 + int(0, 150), int(0, 23), int(0, 59));
    const today = lib.toDateString(now);
    const collegeHours = pick(HOURS);
    const semester = chance(0.8) ? { semesterStartDate: dayAt(int(0, 60)), semesterEndDate: dayAt(int(70, 170)) } : null;
    const events = Object.fromEntries(times(int(0, 5), () => [dayAt(int(0, 170)), 'holiday']));
    const records = times(int(0, 8), (index) => ({ id: `r${index}`, subjectId: 'maths', date: dayAt(int(0, 160)), status: pick(['cancelled', 'holiday', 'absent']), timetableEntryId: entries.length ? pick(entries).id : undefined }));
    const editing = entries.length && chance(0.5) ? pick(entries) : undefined;
    const start = clock();
    const isSame = editing && chance(0.3);
    const draft = {
      repeat: editing ? (editing.date ? 'once' : 'weekly') : pick(['weekly', 'once']), subjectId: pick(['maths', 'physics', 'labs', 'labs', '']),
      day: isSame ? editing.dayOfWeek : chance(0.1) ? undefined : int(0, 6), date: isSame && editing.date ? editing.date : pick([dayAt(int(0, 170)), dayAt(int(0, 170)), '', '2026-02-30']), countsFrom: pick(['semesterStart', 'today']),
      startTime: isSame ? editing.startTime : chance(0.08) ? '' : start, endTime: isSame ? editing.endTime : pick(['', start, clock(), clock(), lib.toDateString ? `${two(Math.min(23, Number(start.slice(0, 2)) + 1))}:${start.slice(3)}` : '']),
      type: pick(['lecture', 'lab']), room: pick(['', 'Room 201', ' B2 ']), faculty: '', color: pick(['', '#112233', '#445566']),
    };
    const context = { entries, records, events, semester, collegeHours, today, editing, getSubjectName: (id) => SUBJECTS.find((subject) => subject.id === id)?.name ?? 'another class' };
    const errors = form.validateClass(draft, context);
    const canSave = Object.keys(errors).length === 0;
    const other = pick(['maths', 'physics', 'labs']);
    const suggested = form.suggestDetails(draft, other, entries);
    return {
      input: { entries, records, events, start: semester?.semesterStartDate ?? null, end: semester?.semesterEndDate ?? null, hasSemester: semester !== null, now: stamp(now), collegeHours, editing: editing?.id ?? null, other, draft: { ...draft, day: draft.day ?? null } },
      errors: Object.fromEntries(Object.entries(errors).map(([field, text]) => [{ subjectId: 'SUBJECT', day: 'DAY', date: 'DATE', startTime: 'START', endTime: 'END', overlap: 'OVERLAP' }[field], text])),
      outside: form.isOutsideCollegeHours(draft, collegeHours),
      clash: form.findWeeklyClash(draft, context)?.id ?? null,
      asks: changesPastWeeks(draft.day, editing, semester, today),
      suggested: [suggested.room, upper(suggested.type)],
      saved: canSave ? planClassChange({ data: form.toEntryData(draft, '#112233'), countsFrom: draft.countsFrom, editing, now, createId: () => 'new' }).map(entryOf) : null,
      added: canSave ? form.describeAdded(form.toEntryData(draft, '#112233')) : null,
      groups: list.groupClassesBySubject(SUBJECTS, entries).map((group) => [list.describeSubject(group), ...group.classes.map((entry) => [entry.id, list.describeClassDay(entry), list.describeClass(entry)])]),
    };
  });

  const DATES = ['', '2026-08-01', '2026-12-31', '2027-01-15', '2027-05-31', '2026-02-30', '2025-01-01', '2028-02-29', '2026-08-02'];
  const profiles = times(400, () => {
    const today = lib.toDateString(new Date(2026, int(0, 23), int(1, 28)));
    const semester = pick([undefined, ...times(14, (index) => index)]);
    const values = { ...profile.toProfileValues(null), email: pick(['', ' a@b.co ', 'a@b', 'a b@c.d', 'x@y.z']), dob: pick(['', '1939-12-31', '2004-02-29', '2005-02-29', '2090-01-01']), currentSemester: semester, semesterStartDate: pick(DATES), semesterEndDate: pick(DATES) };
    const suggested = profile.suggestSemesterDates(today, semester);
    const lastEnd = pick([undefined, '', ...DATES]);
    const next = profile.suggestNextDates(today, semester ?? 3, lastEnd);
    return {
      input: { today, semester: semester ?? null, email: values.email, dob: values.dob, start: values.semesterStartDate, end: values.semesterEndDate, lastEnd: lastEnd ?? null },
      errors: Object.fromEntries(Object.entries(profile.validateProfile(values, today)).map(([field, text]) => [{ email: 'EMAIL', dob: 'DOB', currentSemester: 'SEMESTER', semesterStartDate: 'START', semesterEndDate: 'END' }[field], text])),
      suggested: Object.values(suggested), next: [next.semesterStartDate, next.semesterEndDate],
    };
  });

  const orNull = (value) => value ?? null;
  const FIELDS = { tests: 'TESTS', bestOf: 'BEST_OF', testMarks: 'TEST_MARKS', assignmentMarks: 'ASSIGNMENT', labMarks: 'LAB', examMarks: 'EXAM' };
  const makeRules = (isLab) => ({ tests: pick([undefined, 0, 1, 2, 3, 3, 4, 11]), bestOf: pick([undefined, 0, 1, 2, 2, 3]), testMarks: pick([undefined, 0, 10, 20, 20, 12.5]), hasAssignment: chance(0.7), assignmentMarks: pick([undefined, 0, 5, 10, 10]), labMarks: isLab ? pick([undefined, 0, 25, 25]) : undefined, examMarks: pick([undefined, 0, 50, 50, 60]) });
  const RULES = [settings, { ...settings, cieCount: 4, cieBestOf: 3, cieMaxMarks: 10, aatMaxMarks: 20 }, { ...settings, aatEnabled: false, cieMaxMarks: 25, labCieMaxMarks: 5, labComponentMarks: 40 }, { ...settings, cieCount: 2, cieBestOf: 1, cieMaxMarks: 40 }];
  const marksOf = (item) => item && { components: item.components, targetMarks: item.targetMarks };
  const ruleCases = times(400, () => {
    const isLab = chance(0.5);
    const typed = makeRules(isLab);
    const totals = rules.sumRules(typed);
    const rows = times(int(1, 5), (index) => ({ id: `g${index}`, letter: pick(['S', 'A', 'B', 'C', ' a ', '', 'F']), points: pick([undefined, 10, 9, 8, 7, 4, 0, 11]), minMarks: pick([undefined, 90, 80, 70, 40, 0, 0, 101]) }));
    const before = pick(RULES);
    const after = pick(RULES);
    const subjects = times(int(1, 3), makeSubject).map((subject) => (chance(0.6) ? { ...subject, components: undefined, cieMarks: times(3, () => pick([undefined, null, 5, 15, 20])), aatMarks: pick([undefined, 8]), targetMarks: pick([undefined, { 'legacy-see': 45, 'legacy-cie-2': 18 }]) } : subject));
    const change = migration.planRulesChange({ subjects, before, after });
    return {
      input: { isLab, typed: Object.fromEntries(['tests', 'bestOf', 'testMarks', 'hasAssignment', 'assignmentMarks', 'labMarks', 'examMarks'].map((key) => [key, orNull(typed[key])])), rows: rows.map((row) => ({ ...row, points: orNull(row.points), minMarks: orNull(row.minMarks) })), before, after, subjects },
      problems: Object.fromEntries(Object.entries(rules.findRuleProblems(typed, isLab)).map(([key, text]) => [FIELDS[key], text])),
      total: [totals.internal, totals.total, rules.describeTotalProblem(totals)], canSave: rules.canSaveRules(typed, isLab),
      scale: scale.findScaleProblems(rows), pass: scale.getLowestPass(rows)?.id ?? null,
      saved: scale.toGradeScheme(rows, scheme).boundaries.map((item) => [item.id, item.minMarks, item.maxMarks, item.gradeLetter, item.gradePoints]),
      updates: Object.fromEntries(change.updates.map((item) => [item.id, [lib.listTests ? 0 : 0, ...marksDraftTests(item)]])),
      losses: change.losses.map(({ subjectName, lost }) => [subjectName, ...lost.map(migration.describeLostMarks)]), untouched: change.untouched,
    };
  });
  function marksDraftTests({ components, targetMarks }) {
    const { listTests } = load('src/lib/assessments.ts');
    return [...listTests(components).map((test) => [test.id, orNull(test.earnedMarks), test.maxMarks]), targetMarks];
  }

  const report = { overall: null };
  const cardCases = grades.map(({ input }, index) => {
    const { subjects, rows, gradeEntries } = input;
    const needs = subjects.map((subject) => getSubjectNeeds(subject, input.scheme, settings));
    const reported = { sgpa: pick([undefined, 7.5, 11]), credits: pick([undefined, 0, 20]) };
    const problems = cards.findScorecardProblems(rows, reported);
    const filled = cards.fillFromMarks(rows, needs, input.scheme);
    const update = cards.toSemesterUpdate(rows, reported, ['s0'], 40);
    const subject = subjects[0];
    const { getSubjectComponents } = load('src/lib/gradingEngine.ts');
    const draft = subject && Object.fromEntries(Object.entries(marksDraft.createDraft({ components: getSubjectComponents(subject, settings), targetMarks: subject.targetMarks ?? {} })).map(([id, test]) => [id, chance(0.4) ? marksDraft.typeMark(test, pick([undefined, 5, 19, 70])) : test]));
    const applied = subject && marksDraft.applyDraft(getSubjectComponents(subject, settings), draft);
    const effect = needs[0]?.expected && getSgpaEffect(needs[0].subject.credits, subjects.reduce((sum, item) => sum + item.credits, 0), needs[0].expected.grade, input.scheme);
    const projection = lib.projectSgpa({ subjects, scheme: input.scheme, settings });
    const results = chance(0.5) ? rows : null;
    const performance = buildPerformanceReport({ semesterNumber: 3, projection, needs: sortByExpected(needs), results, scheme: input.scheme, passingMarks: 40 });
    const { attendance, overall } = report.overall ?? semestersAttendance(semesters[index % semesters.length].input);
    const analytics = buildAnalyticsReport({ cgpa: pick([0, 8.255]), overall, attendance: sortByUrgency(attendance), semesters: [] });
    return {
      input: { reported: { sgpa: orNull(reported.sgpa), credits: orNull(reported.credits) }, draft: draft && Object.fromEntries(Object.entries(draft).map(([id, test]) => [id, { isDone: test.isDone, marks: orNull(test.marks) }])) },
      problems: [problems.rows, problems.sgpa ?? null, problems.credits ?? null],
      filled: Object.fromEntries(Object.entries(filled).map(([id, row]) => [id, [row.totalMarks, row.gradePoint, row.gradeLetter ?? null]])),
      update: [update.sgpa ?? null, update.totalCredits ?? null, update.backlogCount, update.backlogCredits, update.sgpaSubjects.length, update.hiddenSgpaSubjects],
      results: rows.map((row) => { const text = describeResult(row, input.scheme, 40); const grade = getResultGrade(row, input.scheme, 40); return [text.text, text.letter, text.isProblem, grade && [grade.letter, grade.points, grade.isBacklog], describeCourse(row)]; }),
      markProblems: subject ? marksDraft.findProblems(getSubjectComponents(subject, settings), draft) : {},
      applied: applied ? marksDraftTests(applied) : null,
      effect: effect ? [effect.adds, effect.most, orNull(effect.oneGradeLower)] : null,
      key: getBarKey(needs).map(({ part, label }) => [part.toUpperCase(), label]),
      names: [...subjects.map(describeSubject), describeSubjectData(subjects, { entries: [], records: [], assignments: [], exams: [], gradeEntries, semesters: [] })],
      performance: results ? null : squash(renderReport(performance, new Date(2026, 11, 27))),
    };
  });
  function semestersAttendance({ entries, records, events, start, end, now, subjects, target }) {
    const semester = { semesterStartDate: start ?? undefined, semesterEndDate: end ?? undefined };
    const attendance = subjects.map((subject) => lib.summarizeSubjectAttendance(subject, target, { entries, records, events, semester, now: new Date(now) }));
    return { attendance, overall: lib.summarizeOverallAttendance(attendance, target) };
  }
  const reportCases = semesters.map(({ input }) => {
    const { attendance, overall } = semestersAttendance(input);
    return { html: squash(renderReport(buildAnalyticsReport({ cgpa: 8.255, overall, attendance: sortByUrgency(attendance), semesters: [{ number: 1, result: { sgpa: 8.255, credits: 20 } }, { number: 2, result: null }] }), new Date(2026, 0, 5))) };
  });

  // One field of a good file is broken at a time, in every way a hand-made file might be.
  const BROKEN = [null, '', 'x', 7, -1, 99, 1.5, true, [], {}, '2026-02-30', '2026-12-22', '9:05 PM', '25:00', '13:00 AM', 'lab', 'elective', '#12345g', '#ABCDEF', undefined];
  function breakOne(value) {
    const copy = structuredClone(value);
    let place = copy;
    let guard = 0;
    while (guard++ < 6) {
      const keys = Object.keys(place);
      if (keys.length === 0) break;
      const key = pick(keys);
      if (typeof place[key] === 'object' && place[key] !== null && chance(0.8)) { place = place[key]; continue; }
      const broken = pick(BROKEN);
      if (broken === undefined) { if (Array.isArray(place)) place.splice(Number(key), 1); else delete place[key]; } else place[key] = broken;
      break;
    }
    return copy;
  }
  const FILE_SUBJECTS = [{ id: 'm1', name: 'Mathematics', code: 'MA401', credits: 4, type: 'theory', faculty: 'Dr Rao', color: '#2050E0', icon: 'calculator' }, { id: 'l1', name: 'Database Lab', code: '', credits: 0, faculty: '' }];
  const good = { type: 'campusiq_timetable', version: '1.0', semester: 4, subjects: FILE_SUBJECTS, entries: [{ subjectId: 'm1', dayOfWeek: 0, startTime: '9:00', endTime: '10:00 AM', room: ' 201 ', type: 'lecture' }, { subjectId: 'l1', dayOfWeek: 1, date: '2026-12-22', startTime: '14:00', endTime: '16:00:00', room: '', type: 'lab', color: '#C22B45' }] };
  const importedOf = (file) => ({
    kind: file.kind.toUpperCase(), semester: file.semester ?? null,
    subjects: file.subjects.map((item) => [item.name, item.code, item.credits, upper(item.type), item.faculty, item.color ?? null, item.icon ?? null]),
    classes: file.classes.map((item) => [item.subjectIndex, item.dayOfWeek, item.date ?? null, item.startTime, item.endTime, item.room, upper(item.type), item.color ?? null]),
  });
  const files = times(1500, (index) => {
    const start = chance(0.3) ? { ...good, type: 'campusiq_subjects' } : good;
    const text = index === 0 ? 'not json' : index === 1 ? `\uFEFF${JSON.stringify(good)}` : JSON.stringify(index === 2 ? good : breakOne(start));
    const result = parseTransferFile(text);
    return { text, problem: result.ok ? null : result.problem, file: result.ok ? importedOf(result.file) : null };
  });

  const goodBackup = {
    exportedAt: '2026-12-20T08:00:00.000Z', profile: { id: 'p', name: 'Asha', enrollmentNumber: '', college: '', branch: '', currentSemester: 3 },
    subjects: [{ id: 's1', name: 'Maths', code: '', shortName: 'M', faculty: '', room: '', color: '#112233', type: 'theory', credits: 4, semesterId: '3' }],
    timetable: [{ id: 'c1', subjectId: 's1', dayOfWeek: 0, startTime: '09:00', endTime: '10:00', room: '', type: 'lecture' }],
    events: { '2026-12-25': 'holiday', '2026-12-10': 'exam', soon: 'holiday' }, attendance: [{ id: 'a1', subjectId: 's1', date: '2026-12-21', status: 'absent' }],
    assignments: [{ id: 'h1', title: 'Essay' }], exams: [{ id: 'e1', subjectId: 's1', date: '2026-12-10', type: 'final' }],
    academic: { semesters: [{ id: 'x', number: 3, name: 'Semester 3', isCurrent: true }], gradeEntries: [{ id: 'g', semesterId: 'x', subjectId: 's1', gradePoint: 9, grade: 'A', credits: 4 }], gradeScheme: scheme },
    settings: { attendanceTarget: 75 }, chats: [{ id: 'q' }],
  };
  // A wrong type in a field no rule names is left to the app's own checks, so only the named ones are broken here.
  const RULED = { subjects: ['id', 'name', 'semesterId', 'credits'], timetable: ['id', 'subjectId', 'dayOfWeek', 'startTime', 'endTime'], attendance: ['id', 'subjectId', 'date', 'status'], assignments: ['id', 'title'], exams: ['id', 'subjectId', 'date', 'type'], chats: ['id'] };
  const backups = times(500, (index) => {
    const file = structuredClone(goodBackup);
    const part = pick(Object.keys(RULED));
    if (index > 0) {
      if (chance(0.8)) file[part][0][pick(RULED[part])] = pick([null, '', 7, true, 'word', '2026-01-01']);
      else if (chance(0.5)) file[pick([...Object.keys(RULED), 'events', 'academic', 'settings', 'exportedAt', 'type'])] = pick([null, 'campusiq_subjects', [], {}]);
      else delete file[pick(Object.keys(file))];
    }
    const text = index === 1 ? '{' : JSON.stringify(file);
    const result = parseBackup(text);
    const data = result.ok ? result.backup : null;
    return { text, problem: result.ok ? null : result.problem, counts: data && [data.subjects.length, data.timetable.length, Object.keys(data.events).sort(), data.attendance.length, data.assignments.length, data.exams.length, data.academic.semesters.length, data.academic.gradeEntries.length, data.chats.length, data.exportedOn ?? null] };
  });

  const WORDS = ['Maths', 'Physics Lab', 'Data', 'Structures', 'Network', 'Law', 'Python', 'Biology', 'Art', 'Design', 'Signals', 'Intro', 'Economics', 'Gym', 'Project', 'Operating Systems', 'Machine Learning', 'DBMS', 'Office'];
  const BRANCHES = ['', 'CSE', 'cs', 'Computer Science', 'computer science & engineering', 'mech', 'Civil', 'EEE', 'ECE', 'Electronics and Communication', 'science', 'B.E. (EC)', 'ISE'];
  const used = times(400, () => {
    const name = times(int(1, 3), () => pick(WORDS)).join(' ');
    const code = pick(['', 'MA101', '21MAT31', 'CS401', 'CSE-2', 'os1', '23ECE', 'PHY', 'dbs']);
    const branch = pick(BRANCHES);
    const colors = times(int(0, 14), () => pick(theme('src/theme/colors.ts').subjectColors));
    const others = pick([0, 20, 26, 28.5, 31]);
    const credits = pick([0, 1.5, 3, 4, 10]);
    const beforeCredits = pick([0, 3, 4]);
    const problems = subjectForm.validateSubject({ ...subjectForm.newDraft('#000000'), name: pick(['', ' ', name]), credits }, { others, before: beforeCredits });
    const courses = pick(pick(bmsce.branches).lists).courses;
    return {
      name, code, branch, colors, others, credits, before: beforeCredits, codes: courses.map((course) => course.code), icon: getSubjectIcon(name, code), own: findOwnBranch(branch, bmsce.branches)?.name ?? null, color: subjectForm.pickColor(colors), creditProblem: problems.credits ?? null,
      imported: toImportedSubjects(courses).map((item) => [item.name, item.code, item.credits, upper(item.type), item.color]),
    };
  });

  const fileNames = times(200, () => {
    const owner = pick([null, { currentSemester: pick([0, 4]), branch: pick([undefined, 'CSE (AI & ML)', '']), college: pick([undefined, 'B.M.S. College']), section: pick([undefined, 'B', '-']) }]);
    return { owner: owner && { id: '', ...owner }, names: [buildFile.getFileName('subjects', owner), buildFile.getFileName('timetable', owner)] };
  });

  return { days, classForms, profiles, rules: ruleCases, cards: cardCases, reports: reportCases, files, backups, subjects: used, fileNames };
}
