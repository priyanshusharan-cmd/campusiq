import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const memory = new Map();
const load = createLoader({
  './storage': { zustandStorage: { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value), removeItem: (key) => memory.delete(key) } },
});
const results = load('src/lib/semesterResults.ts');
const draft = load('src/features/academics/scorecardDraft.ts');
const { getResultGrade, describeCourse } = load('src/features/academics/resultGrade.ts');
const { getSgpaEffect } = load('src/features/academics/sgpaEffect.ts');
const { calcCGPA } = load('src/lib/gradeUtils.ts');
const { useAcademicStore } = load('src/stores/useAcademicStore.ts');
const scheme = load('src/types/grading.ts').DEFAULT_GRADE_SCHEME;

const row = (id, rest = {}) => ({ id, name: id, code: '', credits: '4', totalMarks: '', gradePoint: '', ...rest });
const subject = (id, credits = 4) => ({ id, name: id, code: '', credits });

const semesters = [
  { id: 's1', number: 1, name: 'Semester 1', sgpa: 8, totalCredits: 20 },
  { id: 's2', number: 2, name: 'Semester 2', sgpa: 9, totalCredits: 8, sgpaSubjects: [row('a', { totalMarks: '85', gradePoint: '9' }), row('b')] },
  { id: 's3', number: 3, name: 'Semester 3', sgpa: 0, totalCredits: 4, sgpaSubjects: [row('c')] },
  { id: 's5', number: 5, name: 'Semester 5' },
];
const gradeEntries = [{ id: 'g', semesterId: 's5', subjectId: 'x', grade: 'A', gradePoint: 9, credits: 3 }];

test('semester results add up to the CGPA of the store', () => {
  useAcademicStore.setState({ semesters, gradeEntries });
  const summaries = results.listSemesters(semesters, gradeEntries, 4);
  assert.deepEqual(summaries.map(({ number, isCurrent, result }) => [number, isCurrent, result?.sgpa ?? null]), [[1, false, 8], [2, false, 9], [3, false, null], [4, true, null], [5, false, 9]]);
  assert.equal(calcCGPA(summaries.flatMap(({ result }) => (result ? [result] : []))), useAcademicStore.getState().getCGPA());
});

test('a scorecard lists saved rows, older grades and subjects without a result', () => {
  const rows = results.getScorecardRows(semesters[3], gradeEntries, [subject('x', 3), subject('y')]);
  assert.deepEqual(rows.map(({ id, gradePoint, gradeLetter }) => [id, gradePoint, gradeLetter]), [['x', '9', 'A'], ['y', '', undefined]]);
  const withoutY = results.getScorecardRows({ ...semesters[3], hiddenSgpaSubjects: ['y'] }, gradeEntries, [subject('x', 3), subject('y')]);
  assert.deepEqual(withoutY.map(({ id }) => id), ['x']);
});

test('a semester is final once every course that counts has a result', () => {
  assert.equal(results.getFinalSgpa(semesters[0], []), 8);
  assert.equal(results.getFinalSgpa(semesters[1], []), undefined);
  const complete = { ...semesters[1], sgpaSubjects: [semesters[1].sgpaSubjects[0]] };
  assert.equal(results.getFinalSgpa(complete, []), 9);
  assert.equal(results.getFinalSgpa(complete, [subject('new')]), undefined);
  assert.equal(results.getFinalSgpa({ ...complete, hiddenSgpaSubjects: ['new'] }, [subject('new')]), 9);
  assert.equal(results.getFinalSgpa(undefined, []), undefined);
});

test('marks decide the grade without rounding up, and replace a printed one', () => {
  assert.deepEqual(draft.resultFromMarks(89.9, scheme), { totalMarks: '89.9', gradePoint: '9', gradeLetter: undefined });
  assert.deepEqual(draft.resultFromMarks(undefined, scheme), { totalMarks: '', gradePoint: '', gradeLetter: undefined });
  const edited = draft.applyEdits([row('a', { gradePoint: '10', gradeLetter: 'O' }), row('b')], { a: draft.resultFromMarks(72, scheme) });
  assert.deepEqual(getResultGrade(edited[0], scheme, 40), { letter: 'B', points: 8, isBacklog: false });
  assert.equal(getResultGrade(edited[1], scheme, 40), null);
});

test('fills in results only where every mark is known and none is entered', () => {
  const needs = [
    { subject: subject('a'), open: 0, expected: { percent: 85.129 } },
    { subject: subject('b'), open: 50, expected: { percent: 70 } },
    { subject: subject('c'), open: 0, expected: { percent: 95 } },
  ];
  const rows = [row('a'), row('b'), row('c', { gradePoint: '9' })];
  assert.deepEqual(draft.fillFromMarks(rows, needs, scheme), { a: { totalMarks: '85.12', gradePoint: '9', gradeLetter: undefined } });
});

test('edits add up field by field', () => {
  const edits = draft.mergeEdits({ a: { name: 'Maths' } }, { a: { credits: '3' }, b: draft.NO_RESULT });
  assert.deepEqual(edits, { a: { name: 'Maths', credits: '3' }, b: draft.NO_RESULT });
});

test('a course below the pass mark is a backlog', () => {
  const graded = (marks) => row('a', draft.resultFromMarks(marks, scheme));
  assert.equal(getResultGrade(graded(45), scheme, 50).isBacklog, true);
  assert.deepEqual(getResultGrade(graded(20), scheme, 40), { letter: 'F', points: 0, isBacklog: true });
  assert.equal(getResultGrade(row('a', draft.resultFromGrade(scheme.boundaries[0])), scheme, 40).letter, 'S');
});

test('partial results can be saved and keep the credits of the whole semester', () => {
  const rows = [row('a', { totalMarks: '85', gradePoint: '9' }), row('b')];
  const update = draft.toSemesterUpdate(rows, { sgpa: undefined, credits: undefined }, [], 40);
  assert.deepEqual(update, { sgpa: 9, totalCredits: 8, backlogCount: 0, backlogCredits: 0, sgpaSubjects: rows, hiddenSgpaSubjects: [] });
  assert.equal(results.getFinalSgpa(update, []), undefined);
});

test('clearing every result opens the semester again', () => {
  const update = draft.toSemesterUpdate([row('a')], { sgpa: undefined, credits: undefined }, [], 40);
  assert.equal(update.sgpa, undefined);
  assert.equal(results.getSemesterResult({ id: 's', ...update }, []), null);
});

test('a typed total survives subjects that have no result yet', () => {
  assert.deepEqual(draft.getReportedTotal(semesters[0]), { sgpa: 8, credits: 20 });
  assert.deepEqual(draft.getReportedTotal(semesters[1]), { sgpa: undefined, credits: undefined });
  // Older imports saved an SGPA of 0 next to rows without a result.
  assert.deepEqual(draft.getReportedTotal(semesters[2]), { sgpa: undefined, credits: undefined });
  const update = draft.toSemesterUpdate([row('a')], { sgpa: 8, credits: 20 }, [], 40);
  assert.deepEqual(results.getSemesterResult({ id: 's', ...update }, []), { sgpa: 8, credits: 20 });
});

test('says what is missing before saving', () => {
  const nothing = { sgpa: undefined, credits: undefined };
  assert.deepEqual(draft.findScorecardProblems([row('a')], nothing), { rows: {} });
  assert.deepEqual(draft.findScorecardProblems([row('a', { totalMarks: '101', gradePoint: '10' })], nothing), { rows: { a: 'At most 100' } });
  assert.ok(draft.findScorecardProblems([], { sgpa: 8, credits: undefined }).credits);
  assert.ok(draft.findScorecardProblems([], { sgpa: 11, credits: 20 }).sgpa);
  // A total is ignored once there are results by subject.
  assert.deepEqual(draft.findScorecardProblems([row('a', { gradePoint: '9' })], { sgpa: 8, credits: undefined }), { rows: {} });
});

test('describes courses and what they do to the SGPA', () => {
  assert.equal(describeCourse({ code: 'CS401', credits: '3' }), 'CS401, 3 credits');
  assert.equal(describeCourse({ code: '', credits: '0' }), 'no credits');
  const [top, second] = scheme.boundaries;
  assert.deepEqual(getSgpaEffect(4, 16, second, scheme), { adds: 2.25, most: 2.5, oneGradeLower: 0.25 });
  assert.equal(getSgpaEffect(4, 16, top, scheme).adds, 2.5);
  assert.equal(getSgpaEffect(4, 16, scheme.boundaries.at(-1), scheme).oneGradeLower, null);
  assert.equal(getSgpaEffect(0, 16, top, scheme), null);
});

test('a half-finished semester counts only the credits that have a result', () => {
  const row = (id, credits, gradePoint) => ({ id, name: id, code: '', credits: String(credits), totalMarks: '', gradePoint });
  const semester = { id: 's4', number: 4, sgpa: 10, totalCredits: 14, sgpaSubjects: [row('a', 3, '10'), row('b', 4, ''), row('c', 7, '')] };
  assert.deepEqual(results.getSemesterResult(semester, []), { sgpa: 10, credits: 3 });
});
