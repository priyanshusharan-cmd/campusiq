/** Reading a subject's assessment components as a flat list of tests. */

import type { AssessmentComponent } from '@/types';

/** Every single test, with the tests of a best-of group listed one by one. */
export function listTests(components: readonly AssessmentComponent[]): AssessmentComponent[] {
  return components.flatMap((component) => (component.type === 'grouped' ? listTests(component.children ?? []) : [component]));
}

/** Saved data can hold null for "not yet taken". */
export const isMarked = (test: AssessmentComponent): test is AssessmentComponent & { earnedMarks: number } => test.earnedMarks != null;

/** How many of a group's tests count, or null when all of them do. */
export function getBestOf({ selectionRule, children = [] }: AssessmentComponent): number | null {
  const count = Number(selectionRule?.match(/^best_(\d+)$/)?.[1] ?? children.length);
  return count < children.length ? count : null;
}

/** Marks without needless decimals: 42, 12.5, 36.7. Cut off, not rounded, so that 89.96 never reads as 90. */
export const formatMarks = (marks: number) => String(Math.floor(marks * 10 + 1e-6) / 10);
