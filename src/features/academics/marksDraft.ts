/** Editing a subject's marks: what is typed, and how it is saved. */

import { projectSubjectScore } from '@/lib/gradingEngine';
import type { AssessmentComponent } from '@/types';
import { isMarked, listTests } from '@/lib/assessments';

export interface TestDraft {
  /** The student has this mark. Otherwise it is one to aim for. */
  isDone: boolean;
  /** Undefined while the field is empty. */
  marks: number | undefined;
}

/** By test id. */
export type MarksDraft = Record<string, TestDraft>;

export interface SubjectMarks {
  components: AssessmentComponent[];
  targetMarks: Record<string, number>;
}

export function createDraft({ components, targetMarks }: SubjectMarks): MarksDraft {
  return Object.fromEntries(
    listTests(components).map((test) => [test.id, isMarked(test) ? { isDone: true, marks: test.earnedMarks } : { isDone: false, marks: targetMarks[test.id] }]),
  );
}

/** Typing a number into an empty field means the student has that mark. A target stays a target while it is corrected. */
export function typeMark({ isDone, marks }: TestDraft, typed: number | undefined): TestDraft {
  if (typed === undefined) return { isDone: false, marks: undefined };
  return { isDone: isDone || marks === undefined, marks: typed };
}

const isAboveMax = (test: AssessmentComponent, { marks }: TestDraft) => marks !== undefined && marks > test.maxMarks;

/** The draft in the shape that is saved. Marks above the maximum count as full marks until they are corrected. */
export function applyDraft(components: readonly AssessmentComponent[], draft: MarksDraft): SubjectMarks {
  const targetMarks: Record<string, number> = {};
  const apply = (component: AssessmentComponent): AssessmentComponent => {
    if (component.type === 'grouped') return { ...component, children: component.children?.map(apply) };
    const { isDone, marks } = draft[component.id] ?? { isDone: false, marks: undefined };
    const value = marks === undefined ? undefined : Math.min(marks, component.maxMarks);
    if (!isDone && value !== undefined) targetMarks[component.id] = value;
    return { ...component, earnedMarks: isDone ? value : undefined };
  };
  return { components: components.map(apply), targetMarks };
}

/** What stops each test from being saved, by test id. */
export function findProblems(components: readonly AssessmentComponent[], draft: MarksDraft): Record<string, string> {
  return Object.fromEntries(
    listTests(components).flatMap((test) => {
      const item = draft[test.id];
      if (isAboveMax(test, item)) return [[test.id, `At most ${test.maxMarks}`]];
      return item.isDone && item.marks === undefined ? [[test.id, 'Enter your mark']] : [];
    }),
  );
}

export const isSameDraft = (a: MarksDraft, b: MarksDraft) =>
  Object.keys({ ...a, ...b }).every((id) => a[id]?.isDone === b[id]?.isDone && a[id]?.marks === b[id]?.marks);

/** A test nobody can sit, only used to read the pace off a projection. */
const PROBE: AssessmentComponent = { id: 'pace-probe', name: '', type: 'standalone', maxMarks: 1, weight: 1 };

/**
 * The share of marks the projection gives to a test without a mark or a target, from 0 to 1.
 * Null when there is nothing to go on.
 */
export function getPace({ components, targetMarks }: SubjectMarks): number | null {
  const projection = projectSubjectScore(components, targetMarks);
  const withProbe = projectSubjectScore([...components, PROBE], targetMarks);
  return projection && withProbe ? withProbe.score - projection.score : null;
}
