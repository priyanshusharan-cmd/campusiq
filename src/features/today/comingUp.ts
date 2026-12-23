import type { Assignment, Exam } from '@/types';

type Item = { kind: 'assignments'; date: string; value: Assignment } | { kind: 'exams'; date: string; value: Exam };

const MAX_ITEMS = 4;

/** What fits on Home. The next exam is always there, however many assignments are due before it. */
export function pickNearest(assignments: readonly Assignment[], exams: readonly Exam[]): { items: Item[]; hiddenIn?: Item['kind'] } {
  const all: Item[] = [
    ...assignments.map((value) => ({ kind: 'assignments' as const, date: value.dueDate, value })),
    ...exams.map((value) => ({ kind: 'exams' as const, date: value.date, value })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const items = all.slice(0, MAX_ITEMS);
  const nextExam = all.find((item) => item.kind === 'exams');
  if (nextExam && !items.includes(nextExam)) items[MAX_ITEMS - 1] = nextExam;
  return { items, hiddenIn: all.find((item) => !items.includes(item))?.kind };
}
