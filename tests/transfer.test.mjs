import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const load = createLoader();
const { parseTransferFile } = load('src/features/transfer/transferFile.ts');
const { buildSubjectsFile, buildTimetableFile, getFileName } = load('src/features/transfer/buildFile.ts');

const owner = { currentSemester: 4, branch: 'CSE (AI & ML)', college: 'B.M.S. College', section: 'B' };
const maths = { id: 'm1', name: 'Mathematics', code: 'MA401', credits: 4, type: 'theory', faculty: 'Dr Rao', color: '#2050E0', icon: 'calculator' };
const lab = { id: 'l1', name: 'Database Lab', code: '', credits: 0, type: 'lab', faculty: '', color: '#0A7A5E' };
const lecture = { id: 'e1', subjectId: 'm1', dayOfWeek: 0, startTime: '09:00', endTime: '10:00', room: '201', type: 'lecture' };
const extra = { ...lecture, id: 'e2', subjectId: 'l1', dayOfWeek: 1, date: '2026-12-22', type: 'lab', color: '#C22B45' };

const parse = content => parseTransferFile(typeof content === 'string' ? content : JSON.stringify(content));
const problemIn = content => {
  const result = parse(content);
  assert.equal(result.ok, false);
  return result.problem;
};
const timetable = overrides => ({ type: 'campusiq_timetable', version: '1.0', semester: 4, subjects: [maths, lab], entries: [lecture, extra], ...overrides });
const withClass = changes => timetable({ entries: [{ ...lecture, ...changes }] });
const withSubject = changes => ({ type: 'campusiq_subjects', subjects: [{ ...maths, ...changes }] });

test('an exported timetable imports with the same subjects and classes', () => {
  const { ok, file } = parse(buildTimetableFile(owner, [maths, lab], [lecture, extra]));
  assert.equal(ok, true);
  assert.equal(file.kind, 'timetable');
  assert.equal(file.semester, 4);
  assert.deepEqual(file.subjects.map(({ name, credits, type, color }) => [name, credits, type, color]), [
    ['Mathematics', 4, 'theory', '#2050E0'],
    ['Database Lab', 0, 'lab', '#0A7A5E'],
  ]);
  assert.deepEqual(file.classes.map(({ subjectIndex, dayOfWeek, date, startTime, type, color }) => [subjectIndex, dayOfWeek, date, startTime, type, color]), [
    [0, 0, undefined, '09:00', 'lecture', undefined],
    [1, 1, '2026-12-22', '09:00', 'lab', '#C22B45'],
  ]);
});

test('an exported subjects file imports, and carries no ids or attendance', () => {
  const content = buildSubjectsFile(owner, [maths]);
  assert.deepEqual(Object.keys(content.subjects[0]), ['name', 'code', 'credits', 'type', 'faculty', 'color', 'icon']);
  const { file } = parse(content);
  assert.equal(file.kind, 'subjects');
  assert.deepEqual(file.classes, []);
});

test('files keep the names and types that were used before', () => {
  assert.equal(getFileName('timetable', owner), 'timetable_sectionB_semester4_CSEAIML_BMSCollege.json');
  assert.equal(getFileName('subjects', null), 'subjects_semester1_Branch_College.json');
  assert.equal(buildTimetableFile(owner, [], []).type, 'campusiq_timetable');
  assert.equal(buildSubjectsFile(null, []).version, '1.0');
});

test('older files with loose times and missing details still import', () => {
  const { file } = parse(timetable({
    semester: undefined,
    subjects: [{ id: 'a', name: '  Physics Laboratory ' }, { id: 'b', name: 'Labour Law', credits: 2 }],
    entries: [{ subjectId: 'a', dayOfWeek: 6, startTime: '9:05', endTime: '02:30 PM' }, { subjectId: 'b', dayOfWeek: 0, startTime: '23:00', endTime: '12:15 am' }],
  }));
  assert.equal(file.semester, undefined);
  assert.deepEqual(file.subjects.map(({ name, credits, type }) => [name, credits, type]), [['Physics Laboratory', 3, 'lab'], ['Labour Law', 2, 'theory']]);
  assert.deepEqual(file.classes.map(({ startTime, endTime, type, room }) => [startTime, endTime, type, room]), [['09:05', '14:30', 'lecture', ''], ['23:00', '00:15', 'lecture', '']]);
  assert.equal(parse(`\uFEFF${JSON.stringify(withSubject({}))}`).ok, true);
});

test("a dated class takes its weekday from its date", () => {
  const { file } = parse(withClass({ date: '2026-12-22', dayOfWeek: 5 }));
  assert.equal(file.classes[0].dayOfWeek, 1);
});

test('a colour the app cannot draw is dropped without refusing the file', () => {
  assert.equal(parse(withSubject({ color: 'red' })).file.subjects[0].color, undefined);
});

test('files that are not CampusIQ exports are refused', () => {
  for (const content of ['', 'not json', '[]', 'null', '42', { type: 'other', subjects: [] }, { subjects: [maths] }]) {
    assert.match(problemIn(content), /not exported from CampusIQ/);
  }
  assert.match(problemIn({ type: 'campusiq_subjects' }), /list of subjects is missing/);
  assert.match(problemIn({ type: 'campusiq_subjects', subjects: [] }), /no subjects/);
  assert.match(problemIn(timetable({ entries: undefined })), /list of classes is missing/);
  assert.match(problemIn(timetable({ semester: 'four' })), /semester that is not a number/);
});

test('a malformed subject names the row and what is wrong', () => {
  assert.equal(problemIn({ type: 'campusiq_subjects', subjects: [maths, { code: 'X' }] }), 'Subject 2 has no name.');
  assert.match(problemIn({ type: 'campusiq_subjects', subjects: [maths, null] }), /Subject 2 cannot be read/);
  assert.match(problemIn(withSubject({ name: 7 })), /name that is not text/);
  assert.match(problemIn(withSubject({ credits: '4' })), /credits that is not a number/);
  assert.match(problemIn(withSubject({ credits: -1 })), /not possible/);
  assert.match(problemIn(withSubject({ type: 'sport' })), /unknown type, "sport"/);
});

test('a malformed class names the row and what is wrong', () => {
  assert.match(problemIn(withClass({ subjectId: 'gone' })), /Class 1 belongs to a subject that is not in the file/);
  assert.match(problemIn(withClass({ dayOfWeek: 7 })), /day of the week/);
  assert.match(problemIn(withClass({ dayOfWeek: 1.5 })), /day of the week/);
  assert.match(problemIn(withClass({ startTime: '25:00' })), /start time that is not a time, "25:00"/);
  assert.match(problemIn(withClass({ endTime: '10:75' })), /end time that is not a time/);
  assert.match(problemIn(withClass({ endTime: '13:00 PM' })), /end time that is not a time/);
  assert.match(problemIn(withClass({ endTime: undefined })), /no end time/);
  assert.match(problemIn(withClass({ endTime: '09:00' })), /same time/);
  assert.match(problemIn(withClass({ date: '2026-02-31' })), /date that does not exist/);
  assert.match(problemIn(timetable({ subjects: [maths, { ...lab, id: 'm1' }] })), /same id/);
  assert.match(problemIn(timetable({ subjects: [{ ...maths, id: undefined }] })), /has no id/);
});
