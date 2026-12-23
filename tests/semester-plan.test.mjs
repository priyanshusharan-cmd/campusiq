import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const load = createLoader();
const { getSubjectNeeds } = load('src/features/academics/subjectNeeds.ts');
const { planSemester, suggestTarget, getTargetLimit } = load('src/features/academics/semesterPlan.ts');
const words = load('src/features/academics/gradeWords.ts');
const sgpa = load('src/lib/sgpaProjection.ts');
const { planCgpa, suggestCgpaTarget } = load('src/features/academics/cgpaPlan.ts');
const scheme = load('src/types/grading.ts').DEFAULT_GRADE_SCHEME;

const single = (id, weight, earnedMarks, maxMarks = weight) => ({ id, name: id, type: 'standalone', maxMarks, weight, earnedMarks });
const subject = (id, components, credits = 3) => ({ id, name: id, type: 'theory', credits, components });
/** 50 internal marks and an exam of 50, the most common setup. */
const withInternal = (id, internal, credits) => subject(id, [single('internal', 50, internal), single('exam', 50)], credits);
const needsOf = (item) => getSubjectNeeds(item, scheme);
const summarize = (needs) => needs.options.map(({ grade, needed }) => [grade.gradeLetter, needed]);
const lettersOf = (plan) => plan.goals.map(({ goal }) => goal.grade.gradeLetter).join('');

test('lists the exam marks each grade needs', () => {
  const needs = needsOf(withInternal('a', 43));
  assert.deepEqual(summarize(needs), [['E', 0], ['D', 7], ['C', 17], ['B', 27], ['A', 37], ['S', 47]]);
  assert.equal(needs.lastTest, 'exam');
  assert.equal(needs.open, 50);
  assert.equal(needs.secured, 43);
  assert.equal(needs.possible, 93);
});

test('asks for marks in the paper itself, not for its weight', () => {
  const needs = needsOf(subject('a', [single('internal', 50, 40), single('exam', 50, undefined, 100)]));
  assert.deepEqual(summarize(needs).at(-1), ['S', 100]);
  assert.deepEqual(summarize(needs).at(-2), ['A', 80]);
});

test('never rounds up into a grade', () => {
  // 49.4 + 40 = 89.4, so an S needs 41 and not 40.
  assert.deepEqual(summarize(needsOf(withInternal('a', 49.4))).at(-1), ['S', 41]);
});

test('counts everything that is left when several tests are open', () => {
  const group = { id: 'cie', name: 'CIE', type: 'grouped', maxMarks: 40, weight: 40, selectionRule: 'best_2', children: [single('c1', 20, 15), single('c2', 20), single('c3', 20)] };
  const needs = needsOf(subject('a', [group, single('aat', 10, 10), single('exam', 50)]));
  assert.equal(needs.lastTest, null);
  // 15 of 40 is counted already; the group can still reach 40.
  assert.equal(Math.round(needs.open * 100) / 100, 75);
  assert.deepEqual(summarize(needs).at(-1), ['S', 65]);
});

test('a finished subject has one option and nothing open', () => {
  const needs = needsOf(subject('a', [single('internal', 50, 40), single('exam', 50, 35)]));
  assert.deepEqual(summarize(needs), [['B', 0]]);
  assert.equal(needs.open, 0);
});

test('equal effort asks for the same share everywhere', () => {
  const plan = planSemester([withInternal('a', 45), withInternal('b', 35)].map(needsOf), 9, 'even');
  // At 90% of the exam: 45 + 45 = 90 is an S, 35 + 45 = 80 is an A. At 70%: 80 and 70 give 8.5.
  assert.equal(lettersOf(plan), 'SA');
  assert.equal(plan.share, 0.9);
  assert.equal(plan.sgpa, 9.5);
});

test('fewest marks reaches the target with the least extra work', () => {
  const plan = planSemester([withInternal('a', 45), withInternal('b', 35)].map(needsOf), 9, 'fewest');
  // Two As cost 35 + 45 = 80 marks; an S and a B cost 45 + 35 = 80 as well.
  assert.equal(plan.sgpa, 9);
  assert.equal(plan.goals.reduce((sum, { goal }) => sum + goal.needed, 0), 80);
  const uneven = planSemester([withInternal('a', 50, 4), withInternal('b', 10, 1)].map(needsOf), 8.8, 'fewest');
  assert.equal(lettersOf(uneven), 'SE');
});

test('fewest marks passes every subject, also those without credits', () => {
  const plan = planSemester([withInternal('a', 50, 4), withInternal('b', 10, 0)].map(needsOf), 4, 'fewest');
  assert.equal(lettersOf(plan), 'DE');
});

test('equal effort still passes a subject that needs more than its share', () => {
  const needs = [withInternal('a', 45, 4), withInternal('b', 5, 0)].map(needsOf);
  const plan = planSemester(needs, 8, 'even');
  // 25 of 50 is a B in one subject, but the other needs 35 of 50 to pass.
  assert.equal(lettersOf(plan), 'BE');
  assert.equal(plan.share, 0.5);
  assert.equal(words.describePlan({ plan, style: 'even', target: 8, limit: 10, lostTarget: null }), 'About 50% of the marks left in every subject, more where a pass needs it.');
});

test('an impossible target falls back to the best grades', () => {
  const needs = [withInternal('a', 20), withInternal('b', 40)].map(needsOf);
  for (const style of ['even', 'fewest']) assert.equal(lettersOf(planSemester(needs, 10, style)), 'BS');
  assert.deepEqual(planSemester([], 8, 'even'), { sgpa: 0, share: null, goals: [] });
});

test('says when a pass is out of reach', () => {
  const needs = needsOf(subject('a', [single('internal', 70, 5), single('exam', 30)]));
  const { goals: [{ goal }] } = planSemester([needs], 4, 'fewest');
  assert.deepEqual(words.describeGoal(needs, goal), { text: "can't pass any more", letter: 'F', isProblem: true });
});

test('describes goals in plain words', () => {
  const needs = needsOf(withInternal('a', 43));
  assert.deepEqual(words.describeGoal(needs, needs.options[4]), { text: '37 of 50 for', letter: 'A', isProblem: false });
  assert.equal(words.describeGoal(needs, needs.options[0]).text, 'already safe');
  assert.deepEqual(words.describeExpected(needs), { text: 'heading for 86', letter: 'A', isProblem: false });
  assert.deepEqual(words.describeExpected(needsOf(subject('b', [single('exam', 100)]))), { text: 'no marks yet', letter: '–', isProblem: false });
  assert.equal(words.describeStanding(needs), '43 so far, 93 at best');
  assert.deepEqual(['A+', 'B', 'S', 'O', 'P', 'F', 'D'].map(words.withArticle), ['an A+', 'a B', 'an S', 'an O', 'a P', 'an F', 'a D']);
});

test('the first target is the expected SGPA and never above the best', () => {
  assert.equal(suggestTarget(8.46, 9.6), 8.4);
  assert.equal(suggestTarget(null, 7.25), 7.2);
  assert.equal(suggestTarget(null, 10), 8);
  assert.equal(getTargetLimit(9.3), 9.3);
});

test('plans the SGPA a target CGPA needs', () => {
  const results = [{ sgpa: 8, credits: 20 }, { sgpa: 9, credits: 20 }];
  assert.deepEqual(planCgpa({ results, credits: 20, target: 8.7, bestSgpa: 9.5 }), { requiredSgpa: 9.1, highestCgpa: 8.83, status: 'reachable' });
  assert.equal(planCgpa({ results, credits: 20, target: 8.9, bestSgpa: 9.5 }).status, 'outOfReach');
  assert.equal(planCgpa({ results, credits: 1, target: 5, bestSgpa: 9.5 }).status, 'safe');
  assert.equal(suggestCgpaTarget(8.6), 8.7);
  assert.equal(suggestCgpaTarget(10), 10);
});

test('estimates are cut off, so they never promise more than there is', () => {
  assert.equal(sgpa.formatEstimate(8.46), '8.4');
  assert.equal(sgpa.formatEstimate(8.99), '8.9');
  assert.equal(sgpa.formatEstimate(9), '9.0');
  assert.equal(sgpa.formatEstimate(10), '10');
  assert.equal(words.formatWholeMarks(89.96), '89');
  assert.equal(sgpa.formatProjectedSgpa({ value: 8.43, basis: 'pace' }), '8.4');
  assert.equal(sgpa.formatProjectedSgpa({ value: 8.43, basis: 'final' }), '8.43');
  assert.equal(sgpa.formatProjectedSgpa({ value: null, basis: 'none' }), '–');
});

test('says in one line what an expected SGPA rests on', () => {
  const projection = { value: 8.4, best: 9.57, basis: 'pace', assessedSubjects: 5, includedSubjects: 5, totalSubjects: 5 };
  assert.equal(words.describeProjection(projection), 'at your current scores, 9.5 at best');
  assert.equal(words.describeProjection({ ...projection, basis: 'targets', includedSubjects: 2 }), 'at your target marks in 2 of 5 subjects, 9.5 at best');
  assert.equal(words.describeProjection({ ...projection, value: null, basis: 'none' }), 'add your first marks to see it');
  assert.equal(words.describeProjection({ ...projection, basis: 'final' }), 'all your marks are in');
});

test('explains the plan in one line', () => {
  const needs = [withInternal('a', 45), withInternal('b', 35)].map(needsOf);
  const describe = (target, style, rest = {}) => words.describePlan({ plan: planSemester(needs, target, style), style, target, limit: 9.5, lostTarget: null, ...rest });
  assert.equal(describe(9, 'even'), 'About 90% of the marks left in every subject.');
  assert.equal(describe(9.5, 'fewest'), 'The fewest extra marks that get you there. It is the most you can still get.');
  assert.equal(describe(9.5, 'even', { lostTarget: 9.8 }), '9.8 is out of reach now. 9.5 is the most you can still get.');
  assert.equal(describe(4, 'even'), 'Just enough to pass every subject.');
  const safe = [withInternal('a', 45), withInternal('b', 42)].map(needsOf);
  assert.equal(words.describePlan({ plan: planSemester(safe, 4, 'even'), style: 'even', target: 4, limit: 9.5, lostTarget: null }), 'Your marks so far are already enough.');
});
