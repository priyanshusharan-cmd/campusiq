import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const load = createLoader();
const engine = load('src/lib/gradingEngine.ts');
const marks = load('src/features/academics/marksDraft.ts');
const migration = load('src/features/grading/schemeMigration.ts');
const rules = load('src/features/grading/markingRules.ts');
const scale = load('src/features/grading/gradeScale.ts');
const { DEFAULT_GRADE_SCHEME } = load('src/types/grading.ts');

const before = {
  cieCount: 3, cieBestOf: 2, cieMaxMarks: 20, aatEnabled: true, aatMaxMarks: 10, maxInternalMarks: 50, maxExternalMarks: 50,
  labCieCount: 3, labCieBestOf: 2, labCieMaxMarks: 10, labAatEnabled: true, labAatMaxMarks: 5, labComponentMarks: 25, labMaxInternalMarks: 50, labMaxExternalMarks: 50,
};
/** Marks by test id, for components built from the college's rules. */
const withMarks = (components, given) => components.map((component) => component.children
  ? { ...component, children: withMarks(component.children, given) }
  : { ...component, earnedMarks: given[component.id] });
const theory = (given, rest = {}) => ({ id: 's', name: 'Physics', type: 'theory', credits: 3, components: withMarks(migration.buildScheme(before, false), given), ...rest });
const marksOf = (components) => Object.fromEntries(components.flatMap((component) => component.children ? Object.entries(marksOf(component.children)) : component.earnedMarks === undefined ? [] : [[component.id, component.earnedMarks]]));

test('new rules keep every mark that still fits, also the final exam', () => {
  const subject = theory({ 'legacy-cie-0': 18, 'legacy-cie-1': 15, 'legacy-aat': 9, 'legacy-see': 41 }, { targetMarks: { 'legacy-cie-2': 20 } });
  const change = migration.planRulesChange({ subjects: [subject], before, after: { ...before, cieMaxMarks: 25, aatEnabled: false } });
  assert.deepEqual(marksOf(change.updates[0].components), { 'legacy-cie-0': 18, 'legacy-cie-1': 15, 'legacy-see': 41 });
  assert.deepEqual(change.updates[0].targetMarks, { 'legacy-cie-2': 20 });
  assert.deepEqual(change.losses, [{ subjectName: 'Physics', lost: [{ test: 'AAT / Assignment', marks: 9, reason: 'noSuchTest', maxMarks: 0 }] }]);
});

test('marks above a lower maximum are reported, never cut down', () => {
  const subject = theory({ 'legacy-cie-0': 18, 'legacy-cie-1': 9, 'legacy-see': 41 });
  const { updates, losses } = migration.planRulesChange({ subjects: [subject], before, after: { ...before, cieMaxMarks: 10, maxExternalMarks: 70 } });
  assert.deepEqual(marksOf(updates[0].components), { 'legacy-cie-1': 9, 'legacy-see': 41 });
  assert.deepEqual(losses[0].lost, [{ test: 'CIE 1', marks: 18, reason: 'aboveMax', maxMarks: 10 }]);
});

test('subjects with their own setup and unchanged rules are left alone', () => {
  const custom = { id: 'c', name: 'Project', type: 'theory', credits: 2, components: [{ id: 'report', name: 'Report', type: 'standalone', maxMarks: 100, weight: 100, earnedMarks: 80 }] };
  const lab = { id: 'l', name: 'Physics Lab', type: 'lab', credits: 1, labInternalMarks: [22] };
  const change = migration.planRulesChange({ subjects: [custom, lab], before, after: { ...before, cieMaxMarks: 15, aatMaxMarks: 20 } });
  assert.deepEqual(change, { updates: [], losses: [], untouched: ['Project'] });
});

test('marks saved by older versions move to the new rules', () => {
  const legacy = { id: 'o', name: 'Chemistry', type: 'lab', credits: 3, cieMarks: [8, 7], aatMarks: 5, labInternalMarks: [22] };
  const { updates } = migration.planRulesChange({ subjects: [legacy], before, after: { ...before, labComponentMarks: 30, labAatMaxMarks: 10, labMaxExternalMarks: 40 } });
  assert.deepEqual(marksOf(updates[0].components), { 'legacy-cie-0': 8, 'legacy-cie-1': 7, 'legacy-aat': 5, 'legacy-lab': 22 });
});

test('a lab mark in a subject that is no longer a lab is reported', () => {
  const components = withMarks(migration.buildScheme(before, true), { 'legacy-lab': 20 });
  const { lost } = migration.migrateMarks(components, {}, before, false);
  assert.deepEqual(lost, [{ test: 'Lab Internal', marks: 20, reason: 'noSuchTest', maxMarks: 0 }]);
  assert.equal(migration.followsRules(components, before, true), true);
  assert.equal(migration.followsRules(components, before, false), false);
});

test('rules have to add up to 100', () => {
  const draft = rules.getTheoryRules(before);
  assert.equal(rules.canSaveRules(draft, false), true);
  assert.equal(rules.describeTotalProblem(rules.sumRules({ ...draft, examMarks: 60 })), 'That is 10 too many. It has to add up to 100.');
  assert.equal(rules.describeTotalProblem(rules.sumRules({ ...draft, hasAssignment: false })), '10 marks are missing. It has to add up to 100.');
  assert.deepEqual(rules.findRuleProblems({ ...draft, bestOf: 4 }, false), { bestOf: 'At most 3, the number of tests.' });
  assert.deepEqual(Object.keys(rules.findRuleProblems({ ...rules.getLabRules(before), labMarks: undefined, tests: undefined }, true)), ['tests', 'labMarks']);
});

test('rules survive a round trip to the settings', () => {
  assert.deepEqual({ ...rules.toTheoryConfig(rules.getTheoryRules(before)), ...rules.toLabConfig(rules.getLabRules(before)) }, before);
});

test('a grade scale needs unique, falling steps down to 0', () => {
  const rows = scale.toScaleRows(DEFAULT_GRADE_SCHEME);
  assert.deepEqual(scale.findScaleProblems(rows), {});
  const change = (index, update) => rows.map((row, i) => (i === index ? { ...row, ...update } : row));
  assert.deepEqual(scale.findScaleProblems(change(1, { minMarks: 92 })), { b2: 'Has to start below 90 marks, where S starts.' });
  assert.deepEqual(scale.findScaleProblems(change(1, { points: 10 })), { b2: 'Has to be worth less than S.' });
  assert.deepEqual(Object.keys(scale.findScaleProblems(change(1, { letter: ' s ' }))), ['b1', 'b2']);
  assert.deepEqual(scale.findScaleProblems(change(6, { minMarks: 5 })), { b7: 'The lowest grade has to start at 0 marks.' });
  assert.equal(scale.getLowestPass(rows).letter, 'E');
});

test('saving a scale moves the end of the range below with it', () => {
  const rows = scale.toScaleRows(DEFAULT_GRADE_SCHEME).map((row) => (row.letter === 'S' ? { ...row, minMarks: 85 } : row));
  const { boundaries } = scale.toGradeScheme(rows, DEFAULT_GRADE_SCHEME);
  assert.deepEqual(boundaries.slice(0, 2).map(({ gradeLetter, minMarks, maxMarks }) => [gradeLetter, minMarks, maxMarks]), [['S', 85, 100], ['A', 80, 84.99]]);
  assert.equal(engine.getGradeBoundary({ ...DEFAULT_GRADE_SCHEME, boundaries }, 86).gradeLetter, 'S');
  assert.deepEqual(scale.toGradeScheme(scale.toScaleRows(DEFAULT_GRADE_SCHEME), DEFAULT_GRADE_SCHEME), DEFAULT_GRADE_SCHEME);
});

const single = (id, weight, earnedMarks) => ({ id, name: id, type: 'standalone', maxMarks: weight, weight, earnedMarks });

test('a marks draft saves done tests as marks and the rest as targets', () => {
  const saved = { components: [single('cie', 50, 38), single('lab', 25), single('see', 25)], targetMarks: { see: 20 } };
  const draft = marks.createDraft(saved);
  assert.deepEqual(draft, { cie: { isDone: true, marks: 38 }, lab: { isDone: false, marks: undefined }, see: { isDone: false, marks: 20 } });
  assert.deepEqual(marks.applyDraft(saved.components, draft), saved);
  assert.equal(marks.isSameDraft(draft, { ...draft, lab: { isDone: false, marks: undefined } }), true);
  const edited = { ...draft, lab: { isDone: true, marks: 24 }, see: { isDone: true, marks: undefined } };
  assert.equal(marks.isSameDraft(draft, edited), false);
  assert.deepEqual(marks.findProblems(saved.components, edited), { see: 'Enter your mark' });
  assert.deepEqual(marks.findProblems(saved.components, { ...draft, lab: { isDone: true, marks: 26 } }), { lab: 'At most 25' });
});

test('the pace of a test without a mark matches the projection', () => {
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
  near(marks.getPace({ components: [single('cie', 50, 38), single('see', 50)], targetMarks: {} }), 0.76);
  near(marks.getPace({ components: [single('cie', 50), single('see', 50)], targetMarks: { cie: 40 } }), 0.8);
  assert.equal(marks.getPace({ components: [single('see', 50)], targetMarks: {} }), null);
});

test('typing into an empty field ticks the test, correcting a target does not', () => {
  assert.deepEqual(marks.typeMark({ isDone: false, marks: undefined }, 1), { isDone: true, marks: 1 });
  assert.deepEqual(marks.typeMark({ isDone: true, marks: 1 }, 17), { isDone: true, marks: 17 });
  assert.deepEqual(marks.typeMark({ isDone: false, marks: 40 }, 42), { isDone: false, marks: 42 });
  assert.deepEqual(marks.typeMark({ isDone: true, marks: 1 }, undefined), { isDone: false, marks: undefined });
});
