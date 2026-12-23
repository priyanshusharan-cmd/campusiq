import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const load = createLoader();
const { parseActionDraft } = load('src/features/ai/services/actionDraft.ts');
const { describeProblem, describeRow, showTimes } = load('src/features/ai/review/reviewRows.ts');
const { describeContents, describeSaved, getResultPlace } = load('src/features/ai/review/reviewSections.ts');
const { confirmLabMatch, dependsOnSemester, findProblems, getOpenLabMatches } = load('src/features/ai/review/reviewProblems.ts');
const { getChangeField, readValues, SECTION_FIELDS, toStoredValues } = load('src/features/ai/review/reviewFields.ts');

const draft = (values) => parseActionDraft(JSON.stringify(values));
const saved = (changes = {}) => ({
  subjects: [{ id: 'net', name: 'Computer Networks', code: 'CN', shortName: 'CN', credits: 4, semesterId: '4', type: 'theory', faculty: '', color: '#2050E0' }],
  semesters: [], gradeEntries: [], assignments: [], exams: [], records: [], events: {}, preferences: { attendanceTarget: 85 }, profile: null,
  entries: [{ id: 'c1', subjectId: 'net', dayOfWeek: 0, startTime: '09:00', endTime: '10:00', room: '', type: 'lecture' }],
  gradeScheme: { name: 'Test', boundaries: [{ minMarks: 0, maxMarks: 100, gradeLetter: 'A', gradePoints: 9 }] },
  ...changes,
});
const options = { semester: 4, replaceWeekly: false, replaceDated: false };
const row = (values, section, snapshot = saved()) => ({ ...describeRow(draft(values), section, 0, snapshot) });

test('rows say in two lines what will be saved', () => {
  const lab = { subject: 'Computer Networks', day: 2, start: '14:00', end: '16:00', room: 'Lab 2', type: 'lab' };
  assert.deepEqual(row({ classes: [lab] }, 'classes'), { title: 'Computer Networks', note: '2:00 to 4:00 PM, lab, Lab 2' });
  assert.equal(showTimes('11:00', '12:30'), '11:00 AM to 12:30 PM');
  assert.equal(showTimes('', '10:00'), '? to 10:00 AM');
  assert.deepEqual(row({ results: [{ subject: 'Networks', credits: 4, marks: 86, maxMarks: 100, grade: 'A' }] }, 'results'), { title: 'Networks', note: '4 credits, 86 of 100, grade A' });
  assert.match(row({ attendanceRanges: [{ subject: '', from: '2026-10-05', to: '2026-10-09', start: '', day: 0, status: 'absent' }] }, 'attendanceRanges').note, /^Missed, Mon 5 Oct to Fri 9 Oct, only Mondays$/);
});

test('changes to saved items name the item, its field, and both values', () => {
  const change = (values) => ({ changes: [{ operation: 'update', id: '', field: '', value: '', ...values }] });
  assert.deepEqual(row(change({ target: 'class', id: 'c1', field: 'startTime', value: '11:00' }), 'changes'), { title: 'Computer Networks, Monday 9:00 AM', note: 'Starts: 9:00 AM → 11:00 AM' });
  assert.deepEqual(row(change({ target: 'settings', field: 'attendanceTarget', value: '80' }), 'changes'), { title: 'Your settings', note: 'Attendance target: 85 → 80' });
  assert.deepEqual(row(change({ target: 'subject', id: 'net', operation: 'delete' }), 'changes'), { title: 'Computer Networks', note: 'Delete' });
  assert.deepEqual(row(change({ target: 'calendar', id: '2026-12-25', field: 'type', value: 'holiday' }), 'changes'), { title: 'Fri 25 Dec', note: 'Mark as: Holiday' });
  assert.equal(dependsOnSemester(draft(change({ target: 'settings', field: 'theme', value: 'dark' }))), false);
  assert.equal(dependsOnSemester(draft(change({ target: 'class', id: 'c1', field: 'room', value: '1' }))), true);
  assert.equal(row(change({ target: 'subject', id: 'nope', field: 'name', value: 'X' }), 'changes').title, 'Unknown subject');
  assert.equal(getChangeField({ target: 'calendar', field: 'type' }).choices.length, 1);
});

test('a proposal is summed up in words and leads to where the result can be seen', () => {
  const proposal = draft({ subjects: [{ name: 'A' }], classes: [{ subject: 'A' }, { subject: 'A' }], attendance: [{ subject: 'A', date: '', status: 'absent' }] });
  assert.equal(describeContents(proposal), '1 attendance mark, 2 classes and 1 subject');
  assert.equal(getResultPlace(proposal).href, '/schedule');
  assert.equal(getResultPlace(draft({ reportedSgpa: 8 })).href, '/gpa?tab=tracker');
});

test('each row gets its own problem, found with the rules used for saving', () => {
  const problems = findProblems(draft({
    subjects: [{ name: 'Physics', type: '' }, { name: 'Maths', type: 'theory' }],
    classes: [{ subject: 'Physics', day: 1, start: '09:00', end: '10:00' }, { subject: 'Computer Networks', day: 0, start: '09:30', end: '10:30' }],
    results: [{ subject: 'Physics', credits: 4 }, { subject: 'Maths', credits: 4, gradePoint: 9 }],
  }), saved(), options);
  assert.deepEqual(problems.map(({ section, index }) => `${section} ${index}`), ['classes 1', 'subjects 0', 'results 0']);
  assert.match(problems[0].message, /Overlaps saved class: Computer Networks 9:00 AM to 10:00 AM/);
  assert.deepEqual(problems.map(({ short }) => short).slice(0, 3), ['clashes with Computer Networks', 'say if it has a lab', 'add marks or a grade point']);
  assert.equal(describeProblem(draft({ classes: [{ subject: 'A', day: 3, start: '01:05', end: '02:00' }] }), { section: 'classes', index: 0, short: 'check AM or PM' }), 'Thu 1:05 AM, check AM or PM');
  assert.equal(findProblems(draft({ classes: [{ subject: 'Computer Networks', day: 0, start: '09:30', end: '10:30' }] }), saved(), { ...options, replaceWeekly: true }).length, 0);
});

test('a lab match is confirmed once for all its classes', () => {
  const lab = { subject: 'Computer Networks', mappedFrom: 'CN LAB', type: 'lab', start: '14:00', end: '16:00' };
  const proposal = draft({ classes: [{ ...lab, day: 1 }, { ...lab, day: 3 }] });
  const [match, ...others] = getOpenLabMatches(proposal);
  assert.deepEqual({ ...match }, { label: 'CN LAB', subject: 'Computer Networks', count: 2 });
  assert.equal(others.length, 0);
  // Asked once above the list, so its classes are not listed as problems too.
  assert.equal(findProblems(proposal, saved(), options).length, 0);
  assert.equal(getOpenLabMatches(confirmLabMatch(proposal, match)).length, 0);
});

test('edited values keep their stored type', () => {
  const fields = SECTION_FIELDS.results;
  const values = readValues({ subject: 'Networks', credits: 4, marks: null, gradePoint: 0 }, fields);
  assert.equal(values.credits, '4');
  assert.equal(values.marks, '');
  const stored = toStoredValues({ ...values, credits: '3.5', marks: '' });
  assert.equal(stored.credits, 3.5);
  assert.equal(stored.marks, null);
  assert.equal(stored.gradePoint, 0);
  assert.equal(toStoredValues({ value: '9' }).value, '9');
});

test('saving to another semester says where the classes went', () => {
  const draft = { semester: 5, subjects: [{}], classes: [], results: [] };
  assert.equal(describeSaved(draft, 4), 'Saved to semester 5');
  assert.equal(describeSaved(draft, 5), 'Changes saved');
  assert.equal(describeSaved({ ...draft, semester: null }, 4), 'Changes saved');
  assert.equal(describeSaved({ ...draft, subjects: [] }, 4), 'Changes saved');
});
