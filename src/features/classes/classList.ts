import { format, parseISO } from 'date-fns';
import { compareByStartTime, isOngoing } from '@/lib/schedule';
import { DAY_NAMES, type Subject, type TimetableEntry } from '@/types';
import { formatShortTimeRange } from '@/lib/classTime';

export interface SubjectClasses {
  subject: Subject;
  classes: TimetableEntry[];
}

/** Weekly classes from Monday on, then one-off classes by date. */
function compareClasses(a: TimetableEntry, b: TimetableEntry): number {
  if (a.date && b.date) return a.date.localeCompare(b.date) || compareByStartTime(a, b);
  if (a.date || b.date) return a.date ? 1 : -1;
  return a.dayOfWeek - b.dayOfWeek || compareByStartTime(a, b);
}

/** Every subject from A to Z with its classes, including subjects that have none yet. */
export function groupClassesBySubject(subjects: readonly Subject[], entries: readonly TimetableEntry[]): SubjectClasses[] {
  return [...subjects]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((subject) => ({ subject, classes: entries.filter((entry) => entry.subjectId === subject.id && isOngoing(entry)).sort(compareClasses) }));
}

const count = (amount: number, one: string, many: string) => `${amount} ${amount === 1 ? one : many}`;
export const countClasses = (amount: number): string => count(amount, 'class', 'classes');
export const countSubjects = (amount: number): string => count(amount, 'subject', 'subjects');

/** "Every Monday", or "Extra class, Thu 24 Dec". */
export const describeClassDay = ({ date, dayOfWeek }: TimetableEntry): string =>
  date ? `Extra class, ${format(parseISO(date), 'EEE d MMM')}` : `Every ${DAY_NAMES[dayOfWeek]}`;

/** "9:00 – 10:00, lecture, Room 201". */
export const describeClass = (entry: TimetableEntry): string =>
  [formatShortTimeRange(entry), entry.type, entry.room].filter(Boolean).join(', ');

/** "CS401, Prof. Rao, 6 classes". */
export function describeSubject({ subject, classes }: SubjectClasses): string {
  const text = [subject.code, subject.faculty, classes.length > 0 ? countClasses(classes.length) : 'no classes yet'].filter(Boolean).join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
