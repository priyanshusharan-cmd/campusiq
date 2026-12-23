/** Finished and partly finished semesters, read the same way as the CGPA in the academic store. */

import { calcSGPA } from '@/lib/gradeUtils';
import { getGradedCredits, hasGradedCourse, isScorecardComplete, mergeScorecardRows, type ScorecardRow } from '@/lib/scorecardRows';
import type { GradeEntry, Semester, Subject } from '@/types';

/** A row of a saved scorecard. Imported marksheets also carry the printed grade. */
export type ResultRow = ScorecardRow & { gradeLetter?: string };

export interface SemesterResult {
  sgpa: number;
  credits: number;
}

export interface SemesterSummary {
  number: number;
  /** Undefined for a semester without anything saved. */
  semester?: Semester;
  isCurrent: boolean;
  result: SemesterResult | null;
}

const entriesOf = (semester: Semester, gradeEntries: readonly GradeEntry[]) => gradeEntries.filter((entry) => entry.semesterId === semester.id);

/** What a semester adds to the CGPA, or null while it has no result. Grades saved one by one win over a total. */
export function getSemesterResult(semester: Semester, gradeEntries: readonly GradeEntry[]): SemesterResult | null {
  const entries = entriesOf(semester, gradeEntries);
  if (entries.length > 0) return { sgpa: calcSGPA(entries), credits: entries.reduce((sum, entry) => sum + entry.credits, 0) };
  const hasResult = semester.sgpa != null && (!semester.sgpaSubjects?.length || hasGradedCourse(semester.sgpaSubjects));
  // Subjects without a result yet must not weigh in with the average of the others.
  const credits = semester.sgpaSubjects?.length ? getGradedCredits(semester.sgpaSubjects) : semester.totalCredits;
  if (!hasResult || !credits) return null;
  return { sgpa: semester.sgpa ?? 0, credits };
}

/** Semesters 1 to the current one, and any other that is saved. */
export function listSemesters(semesters: readonly Semester[], gradeEntries: readonly GradeEntry[], currentNumber: number): SemesterSummary[] {
  const upToNow = Array.from({ length: Math.max(1, currentNumber) }, (_, index) => index + 1);
  const numbers = [...new Set([...upToNow, ...semesters.map((semester) => semester.number)])].sort((a, b) => a - b);
  return numbers.map((number) => {
    const semester = semesters.find((item) => item.number === number);
    return { number, semester, isCurrent: number === currentNumber, result: semester ? getSemesterResult(semester, gradeEntries) : null };
  });
}

/** The scorecard of a semester: saved rows, grades from older versions, and subjects without a result yet. */
export function getScorecardRows(semester: Semester | undefined, gradeEntries: readonly GradeEntry[], subjects: readonly Subject[]): ResultRow[] {
  const saved: ResultRow[] = [...(semester?.sgpaSubjects ?? [])];
  for (const entry of semester ? entriesOf(semester, gradeEntries) : []) {
    const subject = subjects.find((item) => item.id === entry.subjectId);
    if (!subject || saved.some((row) => row.id === subject.id)) continue;
    saved.push({ id: subject.id, name: subject.name, code: subject.code, credits: String(entry.credits), totalMarks: '', gradePoint: String(entry.gradePoint), gradeLetter: entry.grade });
  }
  // Courses the student took off this scorecard stay in the subject list, so they must not come back.
  const hidden = new Set(semester?.hiddenSgpaSubjects);
  return mergeScorecardRows(saved, subjects.filter((subject) => !hidden.has(subject.id)));
}

/** The semester's SGPA once every course has a result. A total saved without courses counts as complete. */
export function getFinalSgpa(semester: Semester | undefined, subjects: readonly Subject[]): number | undefined {
  if (!semester?.sgpa) return undefined;
  const isComplete = !semester.sgpaSubjects?.length || isScorecardComplete(getScorecardRows(semester, [], subjects));
  return isComplete ? semester.sgpa : undefined;
}
