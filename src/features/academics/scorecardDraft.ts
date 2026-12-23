/** Editing a semester's scorecard: rules for one row, and what is saved in the end. */

import { getGradeBoundary } from '@/lib/gradingEngine';
import { hasGradedCourse, summarizeScorecard } from '@/lib/scorecardRows';
import type { GradeBoundary, GradeScheme, Semester } from '@/types';
import type { ResultRow } from '@/lib/semesterResults';
import type { SubjectNeeds } from './subjectNeeds';

/** An SGPA and its credits, for semesters where the student only knows the total. */
export interface ReportedTotal {
  sgpa: number | undefined;
  credits: number | undefined;
}

/** Changed fields by row id. They sit on top of the saved rows, so they survive changes underneath. */
export type RowEdits = Record<string, Partial<ResultRow>>;

export const NO_RESULT: Partial<ResultRow> = { totalMarks: '', gradePoint: '', gradeLetter: undefined };

/** Marks decide the grade, and replace one that was picked or printed. */
export function resultFromMarks(marks: number | undefined, scheme: GradeScheme): Partial<ResultRow> {
  if (marks === undefined) return NO_RESULT;
  return { totalMarks: String(marks), gradePoint: String(getGradeBoundary(scheme, marks).gradePoints), gradeLetter: undefined };
}

/** For marksheets that only show grades. */
export const resultFromGrade = ({ gradeLetter, gradePoints }: GradeBoundary): Partial<ResultRow> => ({ totalMarks: '', gradePoint: String(gradePoints), gradeLetter });

/** Results for the rows that are still empty although every mark of the subject is known. */
export function fillFromMarks(rows: readonly ResultRow[], needs: readonly SubjectNeeds[], scheme: GradeScheme): RowEdits {
  const known = new Map(needs.flatMap(({ subject, expected, open }) => (expected && open === 0 ? [[subject.id, expected.percent] as const] : [])));
  return Object.fromEntries(
    rows.flatMap((row) => {
      const percent = known.get(row.id);
      // Cut off at two decimals, like the marks a student can type.
      return percent === undefined || row.gradePoint !== '' ? [] : [[row.id, resultFromMarks(Math.floor(percent * 100 + 1e-6) / 100, scheme)]];
    }),
  );
}

/** Adds changes on top of earlier ones, field by field. */
export const mergeEdits = (edits: RowEdits, changes: RowEdits): RowEdits => ({
  ...edits,
  ...Object.fromEntries(Object.entries(changes).map(([id, change]) => [id, { ...edits[id], ...change }])),
});

export const applyEdits = (rows: readonly ResultRow[], edits: RowEdits): ResultRow[] => rows.map((row) => ({ ...row, ...edits[row.id] }));

/** The total the student typed from a marksheet, if that is all the semester has. */
export function getReportedTotal(semester: Semester | undefined): ReportedTotal {
  const isReported = semester?.sgpa != null && !semester.sgpaSubjects?.length;
  return isReported ? { sgpa: semester.sgpa, credits: semester.totalCredits } : { sgpa: undefined, credits: undefined };
}

export type ScorecardProblems = Partial<Record<'sgpa' | 'credits', string>> & { rows: Record<string, string> };

export function findScorecardProblems(rows: readonly ResultRow[], reported: ReportedTotal): ScorecardProblems {
  const problems: ScorecardProblems = { rows: Object.fromEntries(rows.flatMap((row) => (Number(row.totalMarks) > 100 ? [[row.id, 'At most 100']] : []))) };
  if (hasGradedCourse([...rows])) return problems;
  if (reported.sgpa === undefined && reported.credits === undefined) return problems;
  if (reported.sgpa === undefined || reported.sgpa > 10) problems.sgpa = 'Enter an SGPA from 0 to 10.';
  if (!reported.credits) problems.credits = 'Enter the credits, so it can count towards your CGPA.';
  return problems;
}

type ScorecardUpdate = Pick<Semester, 'sgpa' | 'totalCredits' | 'backlogCount' | 'backlogCredits' | 'sgpaSubjects' | 'hiddenSgpaSubjects'>;

/** The part of a semester that a scorecard changes, for undoing a save. */
export const getSavedResult = ({ sgpa, totalCredits, backlogCount, backlogCredits, sgpaSubjects, hiddenSgpaSubjects }: Semester): ScorecardUpdate => ({
  sgpa,
  totalCredits,
  backlogCount,
  backlogCredits,
  sgpaSubjects,
  hiddenSgpaSubjects,
});

/** What is saved. Results by subject win over a typed total; without either, the semester is open again. */
export function toSemesterUpdate(rows: ResultRow[], reported: ReportedTotal, hidden: string[], passingMarks: number): ScorecardUpdate {
  if (!hasGradedCourse(rows) && reported.sgpa !== undefined) {
    // Rows without results would make the saved total count for nothing.
    return { sgpa: reported.sgpa, totalCredits: reported.credits, backlogCount: 0, backlogCredits: 0, sgpaSubjects: [], hiddenSgpaSubjects: hidden };
  }
  return { ...summarizeScorecard(rows, passingMarks), sgpaSubjects: rows, hiddenSgpaSubjects: hidden };
}
