/** Where a subject is heading and what it still needs for each grade it can reach. */

import {
  calculateSimulatedComponentScore,
  calculateSubjectBounds,
  calculateSubjectPercentage,
  getSubjectComponents,
  getSubjectGrade,
  projectSubjectScore,
  type ScoreBasis,
} from '@/lib/gradingEngine';
import type { GradingSettings } from '@/lib/gradeUtils';
import type { AssessmentComponent, GradeBoundary, GradeScheme, Subject } from '@/types';
import { isMarked, listTests } from '@/lib/assessments';

export interface GradeOption {
  grade: GradeBoundary;
  /** Marks to score out of the marks still open. 0 when the marks so far already earn the grade. */
  needed: number;
}

interface ExpectedResult {
  /** Out of 100. */
  percent: number;
  grade: GradeBoundary;
  basis: ScoreBasis;
}

export interface SubjectNeeds {
  subject: Subject;
  /** Null before the first mark or target. */
  expected: ExpectedResult | null;
  /** Percent of the course already earned, and the percent still possible. */
  secured: number;
  possible: number;
  /** Marks still to be won. 0 when every test is marked. */
  open: number;
  /** The test that is left, when it is the only one. */
  lastTest: string | null;
  /** Grades within reach, lowest first. The first one is already safe. */
  options: GradeOption[];
}

/** Marks a student can still score, and the course score each number of them leads to. */
interface OpenMarks {
  open: number;
  scoreWith: (marks: number) => number;
}

function getOpenMarks(components: AssessmentComponent[], pending: AssessmentComponent[]): OpenMarks {
  if (pending.length === 1) {
    // Asking for marks in that paper matters: it may be out of 100 but count for 50.
    const [test] = pending;
    const scoreWith = (marks: number) =>
      components.reduce((sum, component) => sum + calculateSimulatedComponentScore(component, { [test.id]: marks }, 'simulated'), 0);
    return { open: test.maxMarks, scoreWith };
  }
  const { floor, ceiling } = calculateSubjectBounds(components, {});
  return { open: ceiling - floor, scoreWith: (marks) => floor + marks };
}

export function getSubjectNeeds(subject: Subject, scheme: GradeScheme, settings?: GradingSettings): SubjectNeeds {
  const components = getSubjectComponents(subject, settings);
  const pending = listTests(components.filter(({ weight }) => weight > 0)).filter((test) => !isMarked(test));
  const { open, scoreWith } = getOpenMarks(components, pending);
  const { floor, ceiling } = calculateSubjectBounds(components, {});
  const projection = projectSubjectScore(components, subject.targetMarks);

  const options: GradeOption[] = [];
  for (let marks = 0; marks <= Math.ceil(open); marks++) {
    const needed = Math.min(marks, open);
    const grade = getSubjectGrade(components, scoreWith(needed), scheme);
    if (grade !== options.at(-1)?.grade) options.push({ grade, needed });
  }

  return {
    subject,
    expected: projection && {
      percent: calculateSubjectPercentage(components, projection.score),
      grade: getSubjectGrade(components, projection.score, scheme),
      basis: projection.basis,
    },
    secured: calculateSubjectPercentage(components, floor),
    possible: calculateSubjectPercentage(components, ceiling),
    open,
    lastTest: pending.length === 1 ? pending[0].name : null,
    options,
  };
}

/** Highest expected marks first, then the subjects without any marks. */
export const sortByExpected = (needs: readonly SubjectNeeds[]) => [...needs].sort((a, b) => (b.expected?.percent ?? -1) - (a.expected?.percent ?? -1));
