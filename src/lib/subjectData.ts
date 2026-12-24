import { getSubjectComponents, projectSubjectScore } from '@/lib/gradingEngine';
import type { Assignment, AttendanceRecord, Exam, GradeEntry, Semester, Subject, SubjectType, TimetableEntry } from '@/types';

/** Everything saved that can belong to a subject. */
interface SubjectDataSources {
  entries: readonly TimetableEntry[];
  records: readonly AttendanceRecord[];
  assignments: readonly Assignment[];
  exams: readonly Exam[];
  gradeEntries: readonly GradeEntry[];
  semesters: readonly Semester[];
}

const TYPE_NAMES: Record<SubjectType, string> = { theory: 'theory', lab: 'with lab' };

/** Earlier versions also had "elective", which was counted like theory. */
export const toSubjectType = (saved: unknown): SubjectType => (saved === 'lab' ? 'lab' : 'theory');

/** For example "CS401, 3 credits, theory". */
export const describeSubject = ({ code, credits, type }: Pick<Subject, 'code' | 'credits' | 'type'>) =>
  [code, countOf(credits, 'credit'), TYPE_NAMES[type]].filter(Boolean).join(', ');

export const countOf = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** Joins words the way a sentence does: "a, b and c". */
export function joinWithAnd(parts: readonly string[]): string {
  if (parts.length < 2) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** Whether a subject has marks, target marks or a result in a scorecard. */
function hasMarks(subject: Subject, { gradeEntries, semesters }: SubjectDataSources): boolean {
  if (projectSubjectScore(getSubjectComponents(subject), subject.targetMarks)) return true;
  if (gradeEntries.some((entry) => entry.subjectId === subject.id)) return true;
  return semesters.some(({ sgpaSubjects = [] }) => sgpaSubjects.some((row) => row.id === subject.id && (row.totalMarks || row.gradePoint)));
}

/** What is deleted together with some subjects, such as "3 classes, 12 attendance records and marks". Empty when there is nothing. */
export function describeSubjectData(subjects: readonly Subject[], sources: SubjectDataSources): string {
  const ids = new Set(subjects.map((subject) => subject.id));
  const count = (items: readonly { subjectId: string }[]) => items.filter((item) => ids.has(item.subjectId)).length;
  const counts: readonly [count: number, one: string][] = [
    [count(sources.entries), 'class'],
    [count(sources.records), 'attendance record'],
    [count(sources.assignments), 'assignment'],
    [count(sources.exams), 'exam'],
  ];
  const parts = counts.filter(([total]) => total > 0).map(([total, one]) => countOf(total, one, one === 'class' ? 'classes' : undefined));
  return joinWithAnd(subjects.some((subject) => hasMarks(subject, sources)) ? [...parts, 'marks'] : parts);
}
