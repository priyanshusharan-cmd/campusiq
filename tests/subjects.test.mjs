import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const load = createLoader();
const { findOwnBranch, isUsuallyTaken, toImportedSubjects } = load('src/features/subjects/presetImport.ts');
const { presetColleges } = load('src/features/subjects/presets/index.ts');
const { describeSubject, describeSubjectData, joinWithAnd } = load('src/lib/subjectData.ts');
const { newDraft, pickColor, readSemester, toDraft, toSubjectData, validateSubject } = load('src/features/subjects/subjectForm.ts');
const { subjectColors } = load('src/theme/colors.ts');

const [bmsce] = presetColleges;
const maths = { id: 'm', name: 'Mathematics', code: 'MA401', credits: 4, type: 'theory', semesterId: '4', faculty: '', color: '#2050E0' };

test('a typed branch finds the right list by whole words', () => {
  const find = text => findOwnBranch(text, bmsce.branches)?.name;
  assert.equal(find('Computer Science'), 'Computer Science & Engineering');
  assert.equal(find('CSE (AI & ML)'), 'Computer Science & Engineering');
  assert.equal(find('computer science and engineering'), 'Computer Science & Engineering');
  assert.equal(find('Electronics & Communication'), 'Electronics and Communication Engineering');
  assert.equal(find('EEE'), 'Electrical & Electronics Engineering');
  assert.equal(find('Civil Engineering'), 'Civil Engineering');
  assert.equal(find('CE'), 'Civil Engineering');
  for (const text of ['Aerospace Engineering', 'Science', '', undefined]) assert.equal(find(text), undefined);
});

test('every branch has a list for each of the eight semesters, without repeated rows', () => {
  for (const { name, lists } of bmsce.branches) {
    for (let semester = 1; semester <= 8; semester++) {
      const fitting = lists.filter(list => list.semesters.includes(semester));
      assert.equal(fitting.length, semester <= 2 ? 2 : 1, `${name}, semester ${semester}`);
      for (const { courses } of fitting) {
        assert.ok(courses.length > 0 && courses.every(course => course.name && course.code && course.credits >= 0));
        assert.equal(new Set(courses.map(course => `${course.code}-${course.name}`)).size, courses.length);
      }
    }
  }
});

test('preset subjects get distinct colours and a fitting type', () => {
  const subjects = toImportedSubjects([{ code: 'A', name: 'Database Lab', credits: 1 }, { code: 'B', name: 'Collaborative Design', credits: 3 }]);
  assert.deepEqual(subjects.map(({ type }) => type), ['lab', 'theory']);
  assert.notEqual(subjects[0].color, subjects[1].color);
  assert.equal(isUsuallyTaken({ code: 'Y', name: 'Yoga', credits: 0 }), false);
});

test('deleting a subject lists everything that goes with it', () => {
  const sources = { entries: [], records: [], assignments: [], exams: [], gradeEntries: [], semesters: [] };
  assert.equal(describeSubjectData([maths], sources), '');
  assert.equal(describeSubjectData([maths], {
    ...sources,
    entries: [{ subjectId: 'm' }, { subjectId: 'm' }, { subjectId: 'other' }],
    records: [{ subjectId: 'm' }],
    exams: [{ subjectId: 'm' }],
  }), '2 classes, 1 attendance record and 1 exam');
  assert.equal(describeSubjectData([{ ...maths, cieMarks: [18] }], sources), 'marks');
  assert.equal(describeSubjectData([maths], { ...sources, semesters: [{ sgpaSubjects: [{ id: 'm', totalMarks: '80', gradePoint: '' }] }] }), 'marks');
  assert.equal(describeSubjectData([maths], { ...sources, semesters: [{ sgpaSubjects: [{ id: 'm', totalMarks: '', gradePoint: '' }] }] }), '');
  assert.equal(joinWithAnd(['a']), 'a');
});

test('a subject reads the same with one credit, no code and a lab', () => {
  assert.equal(describeSubject(maths), 'MA401, 4 credits, theory');
  assert.equal(describeSubject({ code: '', credits: 1, type: 'lab' }), '1 credit, with lab');
});

test('a new subject takes an unused colour', () => {
  assert.equal(pickColor([]), subjectColors[0]);
  assert.equal(pickColor([subjectColors[0].toLowerCase(), subjectColors[1]]), subjectColors[2]);
  assert.equal(pickColor([...subjectColors, subjectColors[0]]), subjectColors[1]);
});

test('the form keeps 0 credits and the type, and a new name updates the short name', () => {
  const draft = toDraft({ ...maths, credits: 0, type: 'lab' });
  assert.equal(draft.credits, 0);
  assert.equal(draft.type, 'lab');
  const saved = toSubjectData({ ...draft, name: '  Computer Networks ' });
  assert.equal(saved.name, 'Computer Networks');
  assert.equal(saved.shortName, 'CN');
  assert.equal(saved.icon, undefined);
});

test('a subject needs a name and has to fit the credit limit', () => {
  const draft = { ...newDraft('#2050E0'), name: 'Physics', credits: 4 };
  assert.deepEqual(validateSubject(draft, { others: 26, before: 0 }), {});
  assert.match(validateSubject({ ...draft, name: '  ' }, { others: 0, before: 0 }).name, /name/);
  assert.match(validateSubject(draft, { others: 27, before: 0 }).credits, /31 credits.*30/);
  // A semester that is already over the limit can still be edited, just not grow.
  assert.deepEqual(validateSubject(draft, { others: 40, before: 4 }), {});
  assert.match(validateSubject({ ...draft, credits: 5 }, { others: 40, before: 4 }).credits, /45 credits/);
});

test('a semester in a link is used only when it can be one', () => {
  assert.equal(readSemester('3', 4), 3);
  for (const text of [undefined, '', '0', '-1', '2.5', '99', 'abc']) assert.equal(readSemester(text, 4), 4);
});

test('subjects saved as electives by earlier versions become theory', () => {
  const { toSubjectType } = load('src/lib/subjectData.ts');
  assert.deepEqual(['theory', 'lab', 'elective', undefined].map(toSubjectType), ['theory', 'lab', 'theory', 'theory']);
  const { parseBackup } = load('src/features/settings/data/backupFile.ts');
  const { backup } = parseBackup(JSON.stringify({ subjects: [{ ...maths, id: 'a', semesterId: '4', type: 'elective' }], timetable: [] }));
  assert.equal(backup.subjects[0].type, 'theory');
});
