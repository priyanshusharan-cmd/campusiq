/** Moves a subject's marks from one set of grading rules to another without losing any silently. */

import { isMarked, listTests } from '@/features/academics/assessments';
import type { GradingSettings } from '@/lib/gradeUtils';
import { convertLegacyToComponents, getSubjectComponents } from '@/lib/gradingEngine';
import type { AssessmentComponent, Subject } from '@/types';

interface LostMark {
  test: string;
  marks: number;
  /** The new rules have no such test, or its new maximum is lower than the mark. */
  reason: 'noSuchTest' | 'aboveMax';
  maxMarks: number;
}

interface MigratedMarks {
  components: AssessmentComponent[];
  targetMarks: Record<string, number>;
  lost: LostMark[];
}

/** "CIE 3: 17 marks" with the reason it cannot stay. */
export const describeLostMarks = ({ test, marks, reason, maxMarks }: LostMark) =>
  `${test}: ${marks} marks${reason === 'aboveMax' ? `, above the new maximum of ${maxMarks}` : ''}`;

/** The empty components a subject gets from the college's rules. */
export const buildScheme = (rules: GradingSettings, isLab: boolean) => convertLegacyToComponents([], undefined, undefined, rules, isLab);

const withoutMarks = ({ earnedMarks: _marks, children, ...rest }: AssessmentComponent): AssessmentComponent => ({ ...rest, children: children?.map(withoutMarks) });

const isSameScheme = (a: AssessmentComponent[], b: AssessmentComponent[]) => JSON.stringify(a.map(withoutMarks)) === JSON.stringify(b.map(withoutMarks));

/** Whether a subject already follows the college's rules. */
export const followsRules = (components: AssessmentComponent[], rules: GradingSettings, isLab: boolean) => isSameScheme(components, buildScheme(rules, isLab));

/** Rebuilds the components from the rules and carries over every mark that still fits. */
export function migrateMarks(current: AssessmentComponent[], targetMarks: Record<string, number>, rules: GradingSettings, isLab: boolean): MigratedMarks {
  const scheme = buildScheme(rules, isLab);
  const newTests = new Map(listTests(scheme).map((test) => [test.id, test]));
  const kept = new Map<string, number>();
  const lost: LostMark[] = [];

  for (const test of listTests(current).filter(isMarked)) {
    const newTest = newTests.get(test.id);
    if (newTest && test.earnedMarks <= newTest.maxMarks) kept.set(test.id, test.earnedMarks);
    else lost.push({ test: test.name, marks: test.earnedMarks, reason: newTest ? 'aboveMax' : 'noSuchTest', maxMarks: newTest?.maxMarks ?? 0 });
  }

  const carryOver = (component: AssessmentComponent): AssessmentComponent =>
    component.type === 'grouped' ? { ...component, children: component.children?.map(carryOver) } : { ...component, earnedMarks: kept.get(component.id) };
  // A target is only a wish, so one that is now too high becomes full marks.
  const targets = Object.entries(targetMarks).flatMap(([id, marks]) => {
    const test = newTests.get(id);
    return test ? [[id, Math.min(marks, test.maxMarks)] as const] : [];
  });
  return { components: scheme.map(carryOver), targetMarks: Object.fromEntries(targets), lost };
}

const RULE_TEST = /^legacy-(cie-\d+|aat|lab|see)$/;

/** Subjects can have tests that never came from the college's rules, for example from a shared file. */
const hasOwnSetup = (components: AssessmentComponent[]) => listTests(components).some(({ id }) => !RULE_TEST.test(id));

export interface RulesChange {
  updates: { id: string; components: AssessmentComponent[]; targetMarks: Record<string, number> }[];
  /** Marks that do not fit the new rules, by subject. */
  losses: { subjectName: string; lost: LostMark[] }[];
  /** Subjects with their own setup, which stay as they are. */
  untouched: string[];
}

interface RulesChangeInput {
  /** This semester's subjects. Earlier semesters keep the rules they were marked with. */
  subjects: readonly Subject[];
  before: GradingSettings;
  after: GradingSettings;
}

/** Everything that saving new rules would do to the marks already entered. Changes nothing itself. */
export function planRulesChange({ subjects, before, after }: RulesChangeInput): RulesChange {
  const change: RulesChange = { updates: [], losses: [], untouched: [] };
  for (const subject of subjects) {
    const isLab = subject.type === 'lab';
    if (isSameScheme(buildScheme(before, isLab), buildScheme(after, isLab))) continue;
    const components = getSubjectComponents(subject, before);
    if (hasOwnSetup(components)) {
      change.untouched.push(subject.name);
      continue;
    }
    const { lost, ...migrated } = migrateMarks(components, subject.targetMarks ?? {}, after, isLab);
    change.updates.push({ id: subject.id, ...migrated });
    if (lost.length > 0) change.losses.push({ subjectName: subject.name, lost });
  }
  return change;
}
