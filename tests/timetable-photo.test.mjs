import assert from 'node:assert/strict';
import test from 'node:test';
import { answers } from './support/aiStreams.mjs';
import { createLoader } from './support/loadTs.mjs';

// What is printed on a real kind of timetable: abbreviations, a lab for two batches, breaks and a legend with the faculty.
const COLUMNS = [['9:00', '9:55'], ['9:55', '10:50'], ['10:50', '11:10'], ['11:10', '12:05'], ['12:05', '1:00'], ['1:00', '1:45'], ['1:45', '2:40'], ['2:40', '3:35'], ['3:35', '4:30']];
const COURSES = [
  ['CN', 'Computer Networks', '23CS5PCCON', 4, 'Dr. Kavitha Rao', 'CN LAB'],
  ['AI', 'Artificial Intelligence', '23CS5PCAIN', 4, 'Prof. Sandeep Varma', 'AI LAB'],
  ['TFC', 'Theoretical Foundations of Computations', '23CS5PCTFC', 4, 'Dr. Nagarathna N', ''],
  ['SEP', 'Software Engineering and Project Management', '23CS5PCSEP', 3, 'Prof. Latha N R', ''],
  ['RM', 'Research Methodology and IPR', '23CS5HSRMI', 2, 'Dr. Anitha S', ''],
  ['EVS', 'Environmental Studies', '23MA5BSEVS', 1, 'Prof. Ramesh K', ''],
  ['PROJECT WORK', 'Project Work 1', '23CS5PWPRJ', 2, 'Dr. Kavitha Rao', ''],
];
const WEEK = [
  ['CN', 'AI', null, 'TFC', 'SEP', null, ['CN LAB (B1)', 2], null, null],
  ['TFC', 'CN', null, 'AI', 'RM', null, 'EVS', null, null],
  [['AI LAB (B1)', 2], null, null, 'SEP', 'TFC', null, 'RM', 'CN', null],
  ['SEP', 'RM', null, 'CN', 'AI', null, ['PROJECT WORK', 3], null, null],
  ['AI', 'TFC', null, 'EVS', 'SEP', null, null, null, null],
  ['RM', 'SEP', null, null, null, null, null, null, null],
];
const nameOf = (label) => COURSES.find(([short]) => label === short || label.startsWith(`${short} LAB`))[1];

const classes = WEEK.flatMap((row, day) => row.flatMap((cell, column) => {
  if (!cell) return [];
  const [label, span] = Array.isArray(cell) ? cell : [cell, 1];
  return [{ sourceLabel: label, subject: nameOf(label), day, start: COLUMNS[column][0], end: COLUMNS[column + span - 1][1], room: '', type: label.includes('LAB') ? 'lab' : 'lecture' }];
}));
const NEAT = {
  message: 'I found 7 subjects and 26 weekly classes.',
  semester: 5,
  timeColumns: COLUMNS.map(([start, end]) => ({ start, end })),
  subjects: COURSES.map(([shortName, name, code, credits, faculty, lab]) => ({ name, shortName, code, credits, faculty, type: lab ? 'lab' : '', typeEvidence: lab })),
  classes,
};
/** The same reading with the slips models make: numbers as text, names of days, other words, code fences, missing fields. */
const DAYS = ['Monday', 'Tue', 'WED', 'thursday', 'Fri', 'Saturday'];
const SLOPPY = `\`\`\`json\n${JSON.stringify({
  ...NEAT,
  semester: '5',
  subjects: NEAT.subjects.map(({ typeEvidence, ...subject }) => ({ ...subject, credits: String(subject.credits), type: subject.type ? 'Theory + Lab' : 'Theory' })),
  classes: classes.map(({ room, ...entry }) => ({ ...entry, day: DAYS[entry.day], type: entry.type === 'lab' ? 'Practical' : 'Lecture', subject: entry.type === 'lab' ? entry.subject : COURSES.find(([, name]) => name === entry.subject)[0] })),
})}\n\`\`\``;

function setUp(answer) {
  const requests = [];
  const load = createLoader({
    './storage': { zustandStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } },
    '@/platform/aiDefaults': { aiDefaults: { macOllamaUrl: '' } },
    '@/platform/aiKeys': { getApiKey: async (id) => (id === 'claude' ? 'sk-ant-test' : '') },
    '@/theme': { colorFromString: () => '#2050E0' },
    'expo/fetch': { fetch: async (url, options) => { requests.push(JSON.parse(options.body)); return answers.claude(answer); } },
  });
  const stores = load('src/stores/index.ts');
  stores.useProfileStore.setState({ profile: { name: 'Test', currentSemester: 5, semesterStartDate: '2026-09-01', semesterEndDate: '2026-12-31' } });
  return {
    stores,
    requests,
    prepare: () => load('src/features/ai/services/academicActions.ts').prepareAcademicActions('Add the subjects and weekly classes from this timetable.', { mimeType: 'image/png', data: 'iVBORw0KGgo=' }, [], undefined, () => {}),
    getIssues: (draft) => load('src/features/ai/services/actionDraft.ts').classReviewIssues(draft, load('src/features/ai/services/applyAcademicActions.ts').actionSnapshot(), draft.semester).flat(),
    save: (draft) => load('src/features/ai/services/applyAcademicActions.ts').applyAcademicActions(draft, draft.semester, false),
  };
}

for (const [name, answer] of [['a neat', JSON.stringify(NEAT)], ['a sloppy', SLOPPY]]) {
  test(`${name} answer to a timetable photo becomes the whole timetable`, async () => {
    const { stores, requests, prepare, getIssues, save } = setUp(answer);
    const { draft } = await prepare();
    assert.equal(requests.length, 1, 'one photo costs one request');
    assert.equal(draft.subjects.length, 7);
    assert.equal(draft.classes.length, 26);

    // The student confirms which course each lab belongs to.
    const confirmed = { ...draft, classes: draft.classes.map((entry) => ({ ...entry, mappingConfirmed: true })) };
    assert.deepEqual(getIssues(confirmed), []);
    save(confirmed);

    const subjects = stores.useSubjectStore.getState().subjects;
    const saved = stores.useTimetableStore.getState().entries.map((entry) => [entry.dayOfWeek, entry.startTime, entry.endTime, subjects.find(({ id }) => id === entry.subjectId).name, entry.type]);
    const to24 = (time) => { const [hour, minute] = time.split(':').map(Number); return `${String(hour < 8 ? hour + 12 : hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`; };
    assert.deepEqual(saved.sort(), classes.map((entry) => [entry.day, to24(entry.start), to24(entry.end), entry.subject, entry.type]).sort());
    for (const [, course, code, credits, faculty, lab] of COURSES) {
      const subject = subjects.find((item) => item.name === course);
      assert.deepEqual([subject.code, subject.credits, subject.faculty, subject.type === 'lab'], [code, credits, faculty, lab !== ''], course);
    }
  });
}

test('two batches in one cell are shown as a choice, not as a failed import', async () => {
  const other = { sourceLabel: 'AI LAB (B2)', subject: 'Artificial Intelligence', day: 0, start: '1:45', end: '3:35', room: '', type: 'lab' };
  const { prepare, getIssues } = setUp(JSON.stringify({ ...NEAT, classes: [...classes, other] }));
  const { draft } = await prepare();
  assert.equal(draft.classes.length, 27);
  const issues = getIssues({ ...draft, classes: draft.classes.map((entry) => ({ ...entry, mappingConfirmed: true })) });
  assert.equal(issues.length, 2, 'both batches point at each other');
});
