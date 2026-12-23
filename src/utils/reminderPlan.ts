import { addDays, subMinutes } from 'date-fns';
import { getClassesOnDate, timeToMinutes, toDateString } from '@/lib/schedule';
import type { AttendanceRecord, ClassType, DayEvents, SemesterBounds, Subject, TimetableEntry } from '@/types';

/** iPhones keep at most 64 planned notifications. A few stay free for the weekly digest. */
export const MAX_REMINDERS = 60;
/** How far ahead to look when there are few classes. The plan moves on each time the app opens. */
const DAYS_AHEAD = 56;

export interface ClassReminder {
  entryId: string;
  subjectName: string;
  type: ClassType;
  room: string;
  at: Date;
}

interface ReminderInput {
  entries: readonly TimetableEntry[];
  /** This semester's subjects. Classes of any other subject are skipped. */
  subjects: readonly Subject[];
  semester?: SemesterBounds | null;
  events: DayEvents;
  attendance: readonly AttendanceRecord[];
  minutesBefore: number;
  now: Date;
}

function getReminderTime(day: Date, startTime: string, minutesBefore: number): Date {
  return subMinutes(new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, timeToMinutes(startTime)), minutesBefore);
}

/**
 * The reminders for the classes that will really take place, soonest first.
 * Each has its own date. A reminder that repeats every week would also come on holidays and after the semester.
 */
export function planClassReminders({ entries, subjects, semester, events, attendance, minutesBefore, now }: ReminderInput): ClassReminder[] {
  const names = new Map(subjects.map(({ id, name }) => [id, name]));
  // Marked ahead of time as cancelled, or as one the student will skip.
  const notGoing = new Set(attendance.filter(({ status }) => status !== 'present').map(({ timetableEntryId, date }) => `${timetableEntryId} ${date}`));

  return Array.from({ length: DAYS_AHEAD }, (_, offset) => addDays(now, offset))
    .flatMap((day) => {
      const date = toDateString(day);
      return getClassesOnDate(entries, date, { semester, events }).flatMap((entry): ClassReminder[] => {
        const subjectName = names.get(entry.subjectId);
        const at = getReminderTime(day, entry.startTime, minutesBefore);
        if (!subjectName || at <= now || notGoing.has(`${entry.id} ${date}`)) return [];
        return [{ entryId: entry.id, subjectName, type: entry.type, room: entry.room, at }];
      });
    })
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_REMINDERS);
}
