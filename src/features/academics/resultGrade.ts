import { countOf } from '@/features/subjects/subjectData';
import { summarizeScorecard } from '@/lib/scorecardRows';
import type { GradeScheme } from '@/types';
import type { GradeText } from './gradeWords';
import type { ResultRow } from '@/lib/semesterResults';

interface ResultGrade {
  letter: string;
  points: number;
  isBacklog: boolean;
}

/** The grade of a scorecard row, or null while it has no result. A grade printed on the marksheet wins. */
export function getResultGrade(row: ResultRow, scheme: GradeScheme, passingMarks: number): ResultGrade | null {
  if (row.gradePoint === '') return null;
  const points = Number(row.gradePoint) || 0;
  const letter = row.gradeLetter || scheme.boundaries.find((boundary) => boundary.gradePoints === points)?.gradeLetter || String(points);
  return { letter, points, isBacklog: summarizeScorecard([row], passingMarks).backlogCount > 0 };
}

const countCredits = (credits: string) => (Number(credits) ? countOf(Number(credits), 'credit') : 'no credits');

/** "CS401, 3 credits", leaving out what is missing. */
export const describeCourse = ({ code, credits }: Pick<ResultRow, 'code' | 'credits'>) => [code.trim(), countCredits(credits)].filter(Boolean).join(', ');

/** A result at the end of a line: "4 credits, 86 marks" and the grade. */
export function describeResult(row: ResultRow, scheme: GradeScheme, passingMarks: number): GradeText {
  const grade = getResultGrade(row, scheme, passingMarks);
  if (!grade) return { text: 'no result yet', letter: '–', isProblem: false };
  const marks = row.totalMarks ? `${row.totalMarks} marks` : countCredits(row.credits);
  return { text: grade.isBacklog ? `backlog, ${marks}` : marks, letter: grade.letter, isProblem: grade.isBacklog };
}
