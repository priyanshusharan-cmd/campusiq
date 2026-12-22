import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const load = createLoader();
const { projectSgpa } = load('src/lib/sgpaProjection.ts');
const engine = load('src/lib/gradingEngine.ts');
const scorecard = load('src/lib/scorecardRows.ts');
const scheme = load('src/types/grading.ts').DEFAULT_GRADE_SCHEME;

const single = (id, weight, earnedMarks, maxMarks = weight) => ({ id, name: id, type: 'standalone', maxMarks, weight, earnedMarks });
const bestOf = (count, marks, weight = 40) => ({
  id: 'cie', name: 'CIE', type: 'grouped', maxMarks: weight, weight, selectionRule: `best_${count}`,
  children: marks.map((mark, i) => single(`cie-${i}`, 20, mark)),
});
const subject = (components, rest = {}) => ({ id: 'a', name: 'A', type: 'theory', credits: 4, components, ...rest });
const project = (subjects, rest) => projectSgpa({ subjects, scheme, ...rest });
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);

test('without marks or targets there is no estimate', () => {
  assert.deepEqual(project([subject([single('cie', 50), single('see', 50)])]),
    { value: null, best: 10, basis: 'none', assessedSubjects: 0, includedSubjects: 0, totalSubjects: 1 });
  assert.deepEqual(project([]), { value: null, best: null, basis: 'none', assessedSubjects: 0, includedSubjects: 0, totalSubjects: 0 });
});

test('pending exams follow the pace of the marks so far, not full marks', () => {
  // 38 of 50 is 76%, a B (8). Full marks in the exam would be 88%, an A (9).
  const result = project([subject([single('cie', 50, 38), single('see', 50)])]);
  assert.deepEqual(result, { value: 8, best: 9, basis: 'pace', assessedSubjects: 1, includedSubjects: 1, totalSubjects: 1 });
});

test('target marks replace the pace where they are set', () => {
  const components = [single('cie', 50, 38), single('lab', 25), single('see', 25)];
  const { score, basis } = engine.projectSubjectScore(components, { see: 20 });
  assert.equal(basis, 'targets');
  near(score, 38 + 0.76 * 25 + 20);
  assert.equal(project([subject([single('cie', 50, 38), single('see', 50)], { targetMarks: { see: 50 } })]).value, 9);
});

test('a target for a test that is already marked changes nothing', () => {
  const { score, basis } = engine.projectSubjectScore([single('cie', 50, 38), single('see', 50)], { cie: 50 });
  assert.equal(basis, 'pace');
  near(score, 76);
});

test('targets alone are enough for an estimate and set the pace for the rest', () => {
  const components = [single('cie', 50), single('see', 50)];
  near(engine.projectSubjectScore(components, { cie: 40 }).score, 80);
  assert.deepEqual(project([subject(components, { targetMarks: { cie: 40 } })]),
    { value: 9, best: 10, basis: 'targets', assessedSubjects: 0, includedSubjects: 1, totalSubjects: 1 });
});

test('a target of 0 is respected and targets cannot exceed full marks', () => {
  const components = [single('cie', 50, 50), single('see', 50)];
  near(engine.projectSubjectScore(components, { see: 0 }).score, 50);
  near(engine.projectSubjectScore(components, { see: 500 }).score, 100);
});

test('best-of groups drop the lowest test, before and after projecting', () => {
  // 18 and 10 are the best two so far: 28 of 40, so the third test is projected at 14 and replaces the 10.
  near(engine.projectSubjectScore([bestOf(2, [18, 10, undefined]), single('see', 60)]).score, 32 + 0.7 * 60);
  // With all three marked the 10 is dropped from the pace as well.
  near(engine.projectSubjectScore([bestOf(2, [18, 10, 16]), single('see', 60)]).score, 34 + 0.85 * 60);
  // One test of a best-of-two is half of the group, so it weighs less than the marked lab.
  near(engine.projectSubjectScore([bestOf(2, [20, undefined, undefined]), single('lab', 20, 10), single('see', 40)]).score, 35 + 10 + 0.75 * 40);
});

test('best-of rules work for any count', () => {
  const marks = [20, 20, 20, 20, 0];
  near(engine.calculateComponentScore(bestOf(4, marks, 80)), 80);
  near(engine.calculateComponentScore({ ...bestOf(4, marks, 80), selectionRule: 'all' }), 64);
});

test('the forecaster keeps its meaning: untouched pending tests simulate full marks', () => {
  const components = [bestOf(2, [15, undefined, undefined]), single('see', 60)];
  const bounds = engine.calculateSubjectBounds(components, { see: 30 });
  near(bounds.floor, 15);
  near(bounds.simulated, 40 + 30);
  near(bounds.ceiling, 100);
});

test('a result is final only when nothing is left to assume', () => {
  const marked = subject([single('cie', 50, 40), single('see', 50, 30)]);
  assert.equal(project([marked]).basis, 'final');
  assert.equal(project([marked]).value, 8);
  const partly = project([marked, subject([single('see', 100)])]);
  assert.deepEqual([partly.basis, partly.includedSubjects, partly.totalSubjects], ['pace', 1, 2]);
  assert.deepEqual(project([marked], { finalSgpa: 8.4 }), { value: 8.4, best: 8.4, basis: 'final', assessedSubjects: 1, includedSubjects: 1, totalSubjects: 1 });
});

test('credits weight the estimate, and courses without credits stay out of it', () => {
  const at = (marks, credits) => subject([single('all', 100, marks)], { credits });
  const result = project([at(95, 4), at(75, 2), at(10, 0)]);
  assert.equal(result.value, 9.33);
  assert.equal(result.totalSubjects, 2);
});

test('the estimate never exceeds the best possible SGPA', () => {
  for (let marks = 0; marks <= 50; marks++) {
    for (const targetMarks of [undefined, { see: 0 }, { see: 25 }, { see: 50 }]) {
      const { value, best } = project([subject([single('cie', 50, marks), single('see', 50)], { targetMarks }), subject([single('see', 100)])]);
      assert.ok(value <= best, `${marks}: ${value} > ${best}`);
    }
  }
});

test('a grade boundary is not reached by rounding up', () => {
  assert.equal(project([subject([single('all', 100, 89.6)])]).value, 9);
  assert.equal(project([subject([single('all', 100, 90)])]).value, 10);
  // 0.1 + 0.2 style noise must not cost a grade either.
  assert.equal(engine.getGradeBoundary(scheme, 69.99999999999999).gradeLetter, 'B');
  assert.equal(engine.getGradeBoundary(scheme, 69.99).gradeLetter, 'C');
});

test('older subjects without components use their saved marks, and null means not taken', () => {
  const old = { id: 'a', name: 'A', type: 'theory', credits: 4, cieMarks: [18, null, null] };
  const result = project([old]);
  assert.equal(result.basis, 'pace');
  assert.equal(result.value, 10);
  assert.equal(project([{ ...old, cieMarks: undefined }]).basis, 'none');
  assert.equal(project([{ ...old, components: [] }]).value, 10);
});

test('a scorecard is complete only when every credit-bearing course has a result', () => {
  const row = (id, credits, totalMarks, gradePoint) => ({ id, name: id, code: '', credits, totalMarks, gradePoint });
  assert.equal(scorecard.isScorecardComplete([row('a', '4', '80', '9'), row('b', '0', '', '')]), true);
  assert.equal(scorecard.isScorecardComplete([row('a', '4', '80', '9'), row('b', '3', '', '')]), false);
  assert.deepEqual(scorecard.summarizeScorecard([row('a', '4', '80', '9'), row('b', '3', '', ''), row('c', '2', '30', '0')], 40),
    { sgpa: 6, totalCredits: 9, backlogCount: 1, backlogCredits: 2 });
});
