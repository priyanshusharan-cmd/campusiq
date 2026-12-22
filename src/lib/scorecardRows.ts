export interface ScorecardRow {
  id: string; name: string; code: string; credits: string; totalMarks: string; gradePoint: string;
}
const key = (value: string) => value.trim().toLowerCase();
/** A scorecard owns its saved rows independently of the attendance Subjects list. */
export function mergeScorecardRows(saved: ScorecardRow[], courses: { id: string; name: string; code: string; credits: number }[]): ScorecardRow[] {
  const rows = saved.map(row => ({ ...row }));
  for (const course of courses) {
    const existing = rows.find(row => row.id === course.id || (row.name && key(row.name) === key(course.name)) || (row.code && course.code && key(row.code) === key(course.code)));
    if (!existing) rows.push({ id: course.id, name: course.name, code: course.code || '', credits: String(course.credits ?? 0), totalMarks: '', gradePoint: '' });
  }
  return rows;
}
export function reconcileScorecardEdits(incoming: ScorecardRow[], local: ScorecardRow[], dirty: Map<string, Set<keyof ScorecardRow>>): ScorecardRow[] {
  return incoming.map(row => {
    const previous = local.find(item => item.id === row.id);
    if (!previous) return row;
    const next = { ...row };
    for (const field of dirty.get(row.id) ?? []) next[field] = previous[field];
    return next;
  });
}

/** Credits, marks and grade points are saved as typed text; blank or unreadable text counts as 0. */
const toNumber = (text: string) => parseFloat(text) || 0;
const hasResult = (row: ScorecardRow) => row.totalMarks !== '' || row.gradePoint !== '';
const isGraded = (row: ScorecardRow) => toNumber(row.credits) > 0 && hasResult(row);

/** Whether the scorecard has any result that counts towards an SGPA. */
export function hasGradedCourse(rows: ScorecardRow[]): boolean {
  return rows.some(isGraded);
}

/** Whether every credit-bearing course has a result. */
export function isScorecardComplete(rows: ScorecardRow[]): boolean {
  return rows.every(row => toNumber(row.credits) <= 0 || hasResult(row));
}

export interface ScorecardSummary {
  /** Undefined until a credit-bearing course has a result. */
  sgpa: number | undefined;
  totalCredits: number;
  backlogCount: number;
  backlogCredits: number;
}

/** Totals for a scorecard. Courses without a result keep their credits but do not affect the SGPA. */
export function summarizeScorecard(rows: ScorecardRow[], passingMarks: number): ScorecardSummary {
  const sumCredits = (list: ScorecardRow[]) => list.reduce((sum, row) => sum + toNumber(row.credits), 0);
  const isBacklog = (row: ScorecardRow) => {
    const marks = toNumber(row.totalMarks);
    return toNumber(row.gradePoint) === 0 || (marks > 0 && marks < passingMarks);
  };
  const graded = rows.filter(isGraded);
  const gradedCredits = sumCredits(graded);
  const points = graded.reduce((sum, row) => sum + toNumber(row.gradePoint) * toNumber(row.credits), 0);
  const backlogs = graded.filter(isBacklog);
  return {
    sgpa: gradedCredits > 0 ? Math.round((points / gradedCredits) * 100) / 100 : undefined,
    totalCredits: sumCredits(rows),
    backlogCount: backlogs.length,
    backlogCredits: sumCredits(backlogs),
  };
}
