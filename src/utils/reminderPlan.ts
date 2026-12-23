import { subMinutes } from 'date-fns';
import { getClassesOnDate, isOngoing, timeToMinutes, toDateString } from '@/lib/schedule';
import type { ClassType, DayOfWeek, SemesterBounds, Subject, TimetableEntry } from '@/types';

const MINUTES_PER_DAY = 24 * 60;
const DAYS_PER_WEEK = 7;

export interface ClassReminder {
  entryId: string;
  subjectName: string;
  type: ClassType;
  room: string;
  /** Weekly classes repeat. An extra class is reminded about once, on its own date. */
  when: { kind: 'weekly'; day: DayOfWeek; hour: number; minute: number } | { kind: 'once'; at: Date };
}

interface ReminderInput {
  entries: readonly TimetableEntry[];
  /** This semester's subjects. Classes of any other subject are skipped. */
  subjects: readonly Subject[];
  semester?: SemesterBounds | null;
  minutesBefore: number;
  now: Date;
}

/** A class soon after midnight is reminded about the evening before. */
function getWeeklyTime({ dayOfWeek, startTime }: TimetableEntry, minutesBefore: number) {
  const minute = timeToMinutes(startTime) - minutesBefore;
  const day = minute < 0 ? (dayOfWeek + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK : dayOfWeek;
  const minuteOfDay = (minute + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return { kind: 'weekly' as const, day: day as DayOfWeek, hour: Math.floor(minuteOfDay / 60), minute: minuteOfDay % 60 };
}

function getOneTime(date: string, startTime: string, minutesBefore: number) {
  const [year, month, day] = date.split('-').map(Number);
  return { kind: 'once' as const, at: subMinutes(new Date(year, month - 1, day, 0, timeToMinutes(startTime)), minutesBefore) };
}

/** Which class reminders should exist now. Nothing is planned once the semester is over. */
export function planClassReminders({ entries, subjects, semester, minutesBefore, now }: ReminderInput): ClassReminder[] {
  const names = new Map(subjects.map((subject) => [subject.id, subject.name]));
  const isOver = semester?.semesterEndDate !== undefined && semester.semesterEndDate !== '' && semester.semesterEndDate < toDateString(now);

  return entries.flatMap((entry): ClassReminder[] => {
    const subjectName = names.get(entry.subjectId);
    if (!subjectName || !isOngoing(entry)) return [];
    const details = { entryId: entry.id, subjectName, type: entry.type, room: entry.room };
    if (!entry.date) return isOver ? [] : [{ ...details, when: getWeeklyTime(entry, minutesBefore) }];
    const happens = getClassesOnDate([entry], entry.date, { semester }).length > 0;
    const when = getOneTime(entry.date, entry.startTime, minutesBefore);
    return happens && when.at > now ? [{ ...details, when }] : [];
  });
}
