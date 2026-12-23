import type { AcademicActionDraft } from '../services/actionDraft';
import type { SectionKey } from './reviewFields';

interface SectionName {
  key: SectionKey;
  title: string;
  one: string;
  many: string;
}

/** In the order they are shown. */
export const REVIEW_SECTIONS: readonly SectionName[] = [
  { key: 'changes', title: 'Saved items', one: 'change to a saved item', many: 'changes to saved items' },
  { key: 'attendanceRanges', title: 'Attendance over several days', one: 'attendance period', many: 'attendance periods' },
  { key: 'attendance', title: 'Attendance', one: 'attendance mark', many: 'attendance marks' },
  { key: 'classes', title: 'Classes', one: 'class', many: 'classes' },
  { key: 'subjects', title: 'Subjects', one: 'subject', many: 'subjects' },
  { key: 'results', title: 'Results', one: 'result', many: 'results' },
  { key: 'assignments', title: 'Assignments', one: 'assignment', many: 'assignments' },
  { key: 'exams', title: 'Exams', one: 'exam', many: 'exams' },
];

const joinWords = (words: readonly string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : (words[0] ?? ''));

/** What a proposal holds, such as "8 subjects and 18 classes". */
export function describeContents(draft: AcademicActionDraft): string {
  const counts = REVIEW_SECTIONS.flatMap(({ key, one, many }) => {
    const { length } = draft[key];
    return length > 0 ? [`${length} ${length === 1 ? one : many}`] : [];
  });
  return joinWords(draft.reportedSgpa !== null && draft.results.length === 0 ? [...counts, 'a semester SGPA'] : counts);
}

/** Where the student can see what was just saved. */
export function getResultPlace(draft: AcademicActionDraft): { label: string; href: '/schedule' | '/gpa?tab=tracker' | '/attendance' | '/assignments' | '/exams' | '/academics/subjects' } | null {
  if (draft.classes.length > 0) return { label: 'Open timetable', href: '/schedule' };
  if (draft.results.length > 0 || draft.reportedSgpa !== null) return { label: 'Open results', href: '/gpa?tab=tracker' };
  if (draft.attendance.length > 0 || draft.attendanceRanges.length > 0) return { label: 'Open attendance', href: '/attendance' };
  if (draft.assignments.length > 0) return { label: 'Open assignments', href: '/assignments' };
  if (draft.exams.length > 0) return { label: 'Open exams', href: '/exams' };
  return draft.subjects.length > 0 ? { label: 'Open subjects', href: '/academics/subjects' } : null;
}
