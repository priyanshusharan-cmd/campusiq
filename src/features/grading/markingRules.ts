/** The college's marking rules as a form: what is typed, whether it adds up, and how it is saved. */

import type { GradingSettings } from '@/lib/gradeUtils';
import type { PracticalGradingConfig, TheoryGradingConfig } from '@/stores/useSettingsStore';

/** Undefined while a field is empty. */
type Field = number | undefined;

export interface MarkingRules {
  tests: Field;
  /** How many of the tests count, best ones first. */
  bestOf: Field;
  testMarks: Field;
  hasAssignment: boolean;
  assignmentMarks: Field;
  /** Only for lab subjects. */
  labMarks: Field;
  examMarks: Field;
}

export type RulesField = Exclude<keyof MarkingRules, 'hasAssignment'>;

/** What every course has to add up to. */
const COURSE_TOTAL = 100;
export const MOST_TESTS = 10;

export const getTheoryRules = (s: GradingSettings): MarkingRules => ({
  tests: s.cieCount,
  bestOf: s.cieBestOf,
  testMarks: s.cieMaxMarks,
  hasAssignment: s.aatEnabled,
  assignmentMarks: s.aatMaxMarks,
  labMarks: undefined,
  examMarks: s.maxExternalMarks,
});

export const getLabRules = (s: GradingSettings): MarkingRules => ({
  tests: s.labCieCount,
  bestOf: s.labCieBestOf,
  testMarks: s.labCieMaxMarks,
  hasAssignment: s.labAatEnabled,
  assignmentMarks: s.labAatMaxMarks,
  labMarks: s.labComponentMarks,
  examMarks: s.labMaxExternalMarks,
});

interface RulesTotals {
  tests: number;
  assignment: number;
  lab: number;
  internal: number;
  exam: number;
  total: number;
}

export function sumRules(rules: MarkingRules): RulesTotals {
  const tests = (rules.bestOf ?? 0) * (rules.testMarks ?? 0);
  const assignment = rules.hasAssignment ? (rules.assignmentMarks ?? 0) : 0;
  const lab = rules.labMarks ?? 0;
  const internal = tests + assignment + lab;
  const exam = rules.examMarks ?? 0;
  return { tests, assignment, lab, internal, exam, total: internal + exam };
}

/** What is wrong with each field. Empty when the rules can be saved, apart from their total. */
export function findRuleProblems(rules: MarkingRules, isLab: boolean): Partial<Record<RulesField, string>> {
  const problems: Partial<Record<RulesField, string>> = {};
  const { tests, bestOf, testMarks, hasAssignment, assignmentMarks, labMarks, examMarks } = rules;
  if (!tests || tests > MOST_TESTS) problems.tests = `Enter 1 to ${MOST_TESTS}.`;
  if (!bestOf) problems.bestOf = 'Enter 1 or more.';
  else if (tests && bestOf > tests) problems.bestOf = `At most ${tests}, the number of tests.`;
  if (!testMarks) problems.testMarks = 'Enter the marks for one test.';
  if (hasAssignment && !assignmentMarks) problems.assignmentMarks = 'Enter the marks, or turn assignments off.';
  if (isLab && labMarks === undefined) problems.labMarks = 'Enter the lab marks, or 0.';
  if (!examMarks) problems.examMarks = 'Enter the marks for the final exam.';
  return problems;
}

/** Why rules cannot be saved because of their sum, or null when they add up. */
export function describeTotalProblem({ total }: RulesTotals): string | null {
  if (total === COURSE_TOTAL) return null;
  const difference = Math.round(Math.abs(COURSE_TOTAL - total) * 10) / 10;
  return total > COURSE_TOTAL ? `That is ${difference} too many. It has to add up to ${COURSE_TOTAL}.` : `${difference} marks are missing. It has to add up to ${COURSE_TOTAL}.`;
}

export const canSaveRules = (rules: MarkingRules, isLab: boolean) => Object.keys(findRuleProblems(rules, isLab)).length === 0 && describeTotalProblem(sumRules(rules)) === null;

/** Only call with rules that can be saved: empty fields become 0. */
export function toTheoryConfig(rules: MarkingRules): TheoryGradingConfig {
  return {
    cieCount: rules.tests ?? 0,
    cieBestOf: rules.bestOf ?? 0,
    cieMaxMarks: rules.testMarks ?? 0,
    aatEnabled: rules.hasAssignment,
    aatMaxMarks: rules.assignmentMarks ?? 0,
    maxInternalMarks: sumRules(rules).internal,
    maxExternalMarks: rules.examMarks ?? 0,
  };
}

/** Only call with rules that can be saved: empty fields become 0. */
export function toLabConfig(rules: MarkingRules): PracticalGradingConfig {
  return {
    labCieCount: rules.tests ?? 0,
    labCieBestOf: rules.bestOf ?? 0,
    labCieMaxMarks: rules.testMarks ?? 0,
    labAatEnabled: rules.hasAssignment,
    labAatMaxMarks: rules.assignmentMarks ?? 0,
    labComponentMarks: rules.labMarks ?? 0,
    labMaxInternalMarks: sumRules(rules).internal,
    labMaxExternalMarks: rules.examMarks ?? 0,
  };
}
