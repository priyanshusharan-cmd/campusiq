import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const load = createLoader();
const assignments = load('src/features/assignments/assignmentList.ts');
const assignmentForm = load('src/features/assignments/assignmentForm.ts');
const exams = load('src/features/exams/examList.ts');
const examForm = load('src/features/exams/examForm.ts');

// 22 December 2026 is a Tuesday.
const NOW = new Date('2026-12-22T10:42:00');
const maths = { id: 'maths', name: 'Mathematics' };
const assignment = (id, dueDate, extra = {}) => ({ id, title: id, subjectId: 'maths', dueDate, priority: 'medium', status: 'pending', createdAt: new Date(0), ...extra });
const exam = (id, date, extra = {}) => ({ id, subjectId: 'maths', type: 'midsem', date, ...extra });
const ids = (items, key) => items.map((item) => item[key].id);

test('pending assignments come soonest first, completed ones latest first', () => {
  const all = [assignment('b', '2026-12-25'), assignment('a', '2026-12-20', { status: 'overdue' }), assignment('x', '2026-12-01', { status: 'completed' }), assignment('y', '2026-12-10', { status: 'completed' }), assignment('old', '2026-12-23', { subjectId: 'gone' })];
  assert.deepEqual(ids(assignments.listAssignments(all, [maths], 'pending'), 'assignment'), ['a', 'b']);
  assert.deepEqual(ids(assignments.listAssignments(all, [maths], 'completed'), 'assignment'), ['y', 'x']);
});

test('due dates read as people say them, and a broken date never crashes the list', () => {
  const due = (date) => assignments.describeDue(date, NOW);
  assert.deepEqual(due('2026-12-22'), { text: 'Due today', isUrgent: true });
  assert.deepEqual(due('2026-12-21'), { text: '1 day late', isUrgent: true });
  assert.deepEqual([due('2026-12-23').text, due('2026-12-25').text, due('2026-12-30').text], ['Due tomorrow', 'Due Friday', 'Due Wed 30 Dec']);
  assert.deepEqual(due('next week'), { text: 'No due date yet', isUrgent: false });
  const note = (extra) => assignments.describeAssignment({ assignment: assignment('a', '2026-12-25', extra), subject: maths }, NOW).text;
  assert.deepEqual([note({ priority: 'high' }), note({}), note({ status: 'completed' })], ['Due Friday, Mathematics, high priority', 'Due Friday, Mathematics', 'Was due 25 Dec, Mathematics']);
  assert.equal(note({ status: 'completed', dueDate: '???' }), 'Mathematics');
});

test('the assignments summary leads with what is late', () => {
  const summarize = (...dates) => assignments.summarizePending(dates.map((date) => ({ assignment: assignment(date, date), subject: maths })), NOW);
  assert.equal(summarize('2026-12-20', '2026-12-23'), '1 late, 1 more due within a week');
  assert.equal(summarize('2026-12-23', '2026-12-24'), '2 due within a week');
  assert.equal(summarize('2027-02-01'), 'Nothing due within a week');
});

test('an assignment needs a title, a subject and a real date', () => {
  const draft = { title: ' ', subjectId: '', dueDate: '2026-13-40', priority: 'low', notes: ' ' };
  assert.deepEqual(Object.keys(assignmentForm.validateAssignment(draft)), ['title', 'subjectId', 'dueDate']);
  assert.deepEqual(assignmentForm.validateAssignment({ ...draft, title: 'Report', subjectId: 'maths', dueDate: '2026-12-24' }), {});
  assert.equal(assignmentForm.toAssignmentDraft(assignment('a', 'soon')).dueDate, '');
  assert.equal(assignmentForm.toAssignmentData(draft).notes, undefined);
});

test('an exam is upcoming for its whole day', () => {
  const all = [exam('late', '2026-12-30'), exam('today', '2026-12-22', { startTime: '09:00' }), exam('past', '2026-12-21'), exam('older', '2026-12-01')];
  assert.deepEqual(ids(exams.listExams(all, [maths], 'upcoming', NOW), 'exam'), ['today', 'late']);
  assert.deepEqual(ids(exams.listExams(all, [maths], 'past', NOW), 'exam'), ['past', 'older']);
});

test('days left are counted by calendar day', () => {
  assert.deepEqual(['2026-12-22', '2026-12-23', '2026-12-30', '2026-12-21', 'soon'].map((date) => exams.describeDaysLeft(date, NOW)), ['Today', 'Tomorrow', '8 days', '', '']);
  assert.equal(exams.describeNextExam([{ exam: exam('a', '2026-12-30'), subject: maths }], NOW), 'Next one in 8 days');
  assert.equal(exams.describeNextExam([{ exam: exam('a', '2026-12-23'), subject: maths }], NOW), 'Next one tomorrow');
  assert.equal(exams.describeNextExam([], NOW), undefined);
});

test('an exam shows only the details it has', () => {
  assert.equal(exams.describeExam(exam('a', '2026-12-30', { startTime: '10:00', room: 'Hall A' })), 'Mid semester, Wed 30 Dec, 10:00, Hall A');
  assert.equal(exams.describeExam(exam('a', '2026-12-30')), 'Mid semester, Wed 30 Dec');
  assert.equal(exams.describeExam(exam('a', '30/12')), 'Mid semester, no date yet');
  assert.equal(exams.nameExamType('midsem'), 'Mid semester');
});

test('an exam keeps every field through the form', () => {
  const full = exam('a', '2026-12-30', { startTime: '10:00', room: 'Hall A', syllabus: 'Units 1 to 3', notes: 'Calculator' });
  assert.deepEqual({ id: 'a', ...examForm.toExamData(examForm.toExamDraft(full)) }, full);
  assert.deepEqual(Object.keys(examForm.validateExam({ ...examForm.toExamDraft(full), subjectId: '', date: '' })), ['subjectId', 'date']);
});
