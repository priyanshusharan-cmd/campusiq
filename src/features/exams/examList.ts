import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { isRealDate } from '@/features/create/routeParams';
import { formatShortTime } from '@/lib/dateUtils';
import { toDateString } from '@/lib/schedule';
import { getExamTypeLabel, type Exam, type ExamType, type Subject } from '@/types';

export type ExamFilter = 'upcoming' | 'past';

export interface ExamItem {
  exam: Exam;
  subject: Subject;
}

const EXAM_ORDER: readonly ExamType[] = ['midsem', 'endsem', 'quiz', 'viva', 'practical', 'assignment'];

/** "Mid semester" for "midsem". */
export const nameExamType = (type: ExamType): string => {
  const label = getExamTypeLabel(type);
  return label.charAt(0) + label.slice(1).toLowerCase();
};

export const EXAM_TYPES = EXAM_ORDER.map((value) => ({ value, label: nameExamType(value) }));

/** An exam stays upcoming for its whole day. One saved without a real date stays in view so it can be fixed. */
const isPast = (exam: Exam, today: string): boolean => isRealDate(exam.date) && exam.date < today;

/** This semester's exams: upcoming ones soonest first, past ones latest first. */
export function listExams(exams: readonly Exam[], subjects: readonly Subject[], filter: ExamFilter, now: Date): ExamItem[] {
  const today = toDateString(now);
  const direction = filter === 'upcoming' ? 1 : -1;
  const when = ({ date, startTime = '' }: Exam) => `${date} ${startTime}`;
  return exams
    .filter((exam) => isPast(exam, today) === (filter === 'past'))
    .flatMap((exam) => {
      const subject = subjects.find(({ id }) => id === exam.subjectId);
      return subject ? [{ exam, subject }] : [];
    })
    .sort((a, b) => direction * when(a.exam).localeCompare(when(b.exam)));
}

/** "Mid semester, Wed 30 Dec, 10:00, Hall A", leaving out what is not known. */
export function describeExam({ type, date, startTime, room }: Exam): string {
  const day = isRealDate(date) ? format(parseISO(date), 'EEE d MMM') : 'no date yet';
  return [nameExamType(type), day, startTime ? formatShortTime(startTime) : null, room].filter(Boolean).join(', ');
}

/** "Today", "Tomorrow" or "8 days". Empty for past exams and unknown dates. */
export function describeDaysLeft(date: string, now: Date): string {
  if (!isRealDate(date)) return '';
  const days = differenceInCalendarDays(parseISO(date), now);
  if (days < 0) return '';
  if (days === 0) return 'Today';
  return days === 1 ? 'Tomorrow' : `${days} days`;
}

/** The one line under the title: how far away the next exam is. The list says which one. */
export function describeNextExam(upcoming: readonly ExamItem[], now: Date): string | undefined {
  const left = upcoming.map(({ exam }) => describeDaysLeft(exam.date, now)).find(Boolean);
  if (!left) return undefined;
  return `Next one ${/\d/.test(left) ? `in ${left}` : left.toLowerCase()}`;
}
