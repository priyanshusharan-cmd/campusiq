/** The grade scale as a form. */

import { generateId, type GradeBoundary, type GradeScheme } from '@/types';

export interface ScaleRow {
  id: string;
  letter: string;
  /** Undefined while a field is empty. */
  points: number | undefined;
  minMarks: number | undefined;
}

export const MAX_POINTS = 10;
/** A pass and a fail. */
export const FEWEST_GRADES = 2;
const TOP_MARKS = 100;
/** Saved scales write the end of a range as 79.99, just under the next one. */
const RANGE_GAP = 0.01;

export const toScaleRows = ({ boundaries }: GradeScheme): ScaleRow[] =>
  [...boundaries].sort((a, b) => b.minMarks - a.minMarks).map(({ id, gradeLetter, gradePoints, minMarks }) => ({ id, letter: gradeLetter, points: gradePoints, minMarks }));

export const createScaleRow = (): ScaleRow => ({ id: generateId(), letter: '', points: undefined, minMarks: undefined });

/** What is wrong with a row on its own or next to the one above it. */
function findRowProblem(row: ScaleRow, above: ScaleRow | undefined, letters: readonly string[]): string | null {
  const { letter, points, minMarks } = row;
  if (!letter.trim()) return 'Enter the grade.';
  if (letters.filter((other) => other === letter.trim().toUpperCase()).length > 1) return `${letter.trim()} is in the list twice.`;
  if (points === undefined || points > MAX_POINTS) return `Points go from 0 to ${MAX_POINTS}.`;
  if (minMarks === undefined || minMarks > TOP_MARKS) return `Marks go from 0 to ${TOP_MARKS}.`;
  if (above?.minMarks !== undefined && minMarks >= above.minMarks) return `Has to start below ${above.minMarks} marks, where ${above.letter} starts.`;
  if (above?.points !== undefined && points >= above.points) return `Has to be worth less than ${above.letter}.`;
  return null;
}

/** Problems by row id. The lowest grade has to start at 0, so that every mark has a grade. */
export function findScaleProblems(rows: readonly ScaleRow[]): Record<string, string> {
  const letters = rows.map(({ letter }) => letter.trim().toUpperCase());
  const problems = rows.map((row, index) => {
    const problem = findRowProblem(row, rows[index - 1], letters);
    const isLowest = index === rows.length - 1;
    return [row.id, problem ?? (isLowest && row.minMarks !== 0 ? 'The lowest grade has to start at 0 marks.' : null)] as const;
  });
  return Object.fromEntries(problems.flatMap(([id, problem]) => (problem ? [[id, problem]] : [])));
}

/** Only call with rows that have no problems. Each range ends just below the next grade. */
export function toGradeScheme(rows: readonly ScaleRow[], scheme: GradeScheme): GradeScheme {
  const boundaries = rows.map(({ id, letter, points = 0, minMarks = 0 }, index): GradeBoundary => {
    const above = rows[index - 1]?.minMarks;
    return { id, gradeLetter: letter.trim(), gradePoints: points, minMarks, maxMarks: above === undefined ? TOP_MARKS : Math.round((above - RANGE_GAP) * 100) / 100 };
  });
  return { ...scheme, boundaries };
}

/** The marks at which the lowest passing grade starts. */
export const getLowestPass = (rows: readonly ScaleRow[]) => rows.findLast(({ points }) => points !== undefined && points > 0);
