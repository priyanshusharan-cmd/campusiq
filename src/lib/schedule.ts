/** The one place that decides which classes happen on a date, and when they are over. */

import { eachDayOfInterval, format, parseISO, startOfMonth } from 'date-fns';
import type { DayEvents, DayOfWeek, SemesterBounds, TimetableEntry, TimeSlot } from '@/types';

const MINUTES_PER_DAY = 24 * 60;
const TWELVE_HOUR_TIME = /^(\d{1,2}):?(\d{2})?\s*([AP]M)$/i;

/** Minutes after midnight for "09:00", "9:00" or "9:00 PM". Unreadable text counts as midnight. */
export function timeToMinutes(time: string): number {
  const text = time?.trim() ?? '';
  const twelveHour = text.match(TWELVE_HOUR_TIME);
  if (twelveHour) {
    const [, hours, minutes = '0', period] = twelveHour;
    const hoursAfterMidnight = (Number(hours) % 12) + (period.toUpperCase() === 'PM' ? 12 : 0);
    return hoursAfterMidnight * 60 + Number(minutes);
  }
  const [hours, minutes] = text.split(':').map((part) => parseInt(part, 10) || 0);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

export function toDateString(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/** Monday is 0. */
export function getDayOfWeek(date: string): DayOfWeek {
  return ((parseISO(date).getDay() + 6) % 7) as DayOfWeek;
}

/** Compares by clock time, because "9:00" sorts after "10:00" as text. */
export function compareByStartTime(a: TimeSlot, b: TimeSlot): number {
  return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
}

/** Start and end in minutes after midnight. An end earlier than the start falls on the next day. */
function getSlotMinutes({ startTime, endTime }: TimeSlot): { start: number; end: number } {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  return { start, end: end < start ? end + MINUTES_PER_DAY : end };
}

export function hasClassEnded(slot: TimeSlot, date: string, now: Date): boolean {
  const day = parseISO(date);
  const endsAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, getSlotMinutes(slot).end);
  return endsAt <= now;
}

/** Whether a class fits inside the college day, which may itself run past midnight. */
export function isWithinHours(slot: TimeSlot, hours: TimeSlot): boolean {
  const day = getSlotMinutes(hours);
  const { start, end } = getSlotMinutes(slot);
  const shift = start < day.start ? MINUTES_PER_DAY : 0;
  return end + shift <= day.end;
}

function isWithinSemester(date: string, { semesterStartDate, semesterEndDate }: SemesterBounds): boolean {
  if (semesterStartDate && date < semesterStartDate) return false;
  return !semesterEndDate || date <= semesterEndDate;
}

/** Weekly classes that moved to another day are kept only for the weeks before. */
export const isOngoing = (entry: TimetableEntry): boolean => !entry.endsOn;

function takesPlaceOn(entry: TimetableEntry, date: string, day: DayOfWeek): boolean {
  if (entry.date) return entry.date === date;
  if (entry.dayOfWeek !== day || (entry.startsOn && date < entry.startsOn)) return false;
  return !entry.endsOn || date <= entry.endsOn;
}

/** The recurring classes of a weekday, without one-off extra classes. */
export function getWeeklyClasses<T extends TimetableEntry>(entries: readonly T[], day: DayOfWeek): T[] {
  return entries.filter((entry) => !entry.date && isOngoing(entry) && entry.dayOfWeek === day).sort(compareByStartTime);
}

export interface ScheduleRules {
  semester?: SemesterBounds | null;
  /** Leave out to include the classes that a holiday replaces. */
  events?: DayEvents;
}

/** Classes on one date: its weekly classes plus extra classes dated that day, in time order. */
export function getClassesOnDate<T extends TimetableEntry>(
  entries: readonly T[],
  date: string,
  { semester, events }: ScheduleRules = {}
): T[] {
  if (events?.[date] || !isWithinSemester(date, semester ?? {})) return [];
  const day = getDayOfWeek(date);
  return entries
    .filter((entry) => takesPlaceOn(entry, date, day))
    .sort(compareByStartTime);
}

export interface ClassOccurrence {
  date: string;
  entry: TimetableEntry;
}

/**
 * Every class from the semester start through today, oldest first.
 * Without a semester start date, counting begins on the 1st of this month.
 */
export function listClassesToDate(
  entries: readonly TimetableEntry[],
  now: Date,
  { semester, events }: ScheduleRules = {}
): ClassOccurrence[] {
  const start = semester?.semesterStartDate ? parseISO(semester.semesterStartDate) : startOfMonth(now);
  const semesterEnd = semester?.semesterEndDate ? parseISO(semester.semesterEndDate) : now;
  const end = semesterEnd < now ? semesterEnd : now;
  if (start > end) return [];

  return eachDayOfInterval({ start, end }).flatMap((day) => {
    const date = toDateString(day);
    return getClassesOnDate(entries, date, { semester, events }).map((entry) => ({ date, entry }));
  });
}

export interface DayStatus<T extends TimeSlot> {
  /** The class in progress. */
  current: T | null;
  /** The next class to start. */
  next: T | null;
  minutesToNext: number | null;
  /** Minutes until the current class ends. */
  minutesLeft: number | null;
  /** How many classes are not over yet, counting the current one. */
  remaining: number;
  /** How many classes are over. */
  done: number;
}

/** Where a student is in the day. `classes` are one date's classes in time order; `now` is "HH:mm". */
export function getDayStatus<T extends TimeSlot>(classes: readonly T[], now: string): DayStatus<T> {
  const minute = timeToMinutes(now);
  const slots = classes.map((item) => ({ item, ...getSlotMinutes(item) }));
  const current = slots.find(({ start, end }) => start <= minute && minute < end);
  const next = slots.find(({ start }) => start > minute);
  const done = slots.filter(({ end }) => end <= minute).length;

  return {
    current: current?.item ?? null,
    next: next?.item ?? null,
    minutesToNext: next ? next.start - minute : null,
    minutesLeft: current ? current.end - minute : null,
    remaining: slots.length - done,
    done,
  };
}

/** Earlier versions of the app also marked exam days. Their classes did not count either, which is what a holiday does. */
export const toHolidays = (events: Record<string, unknown> | undefined): DayEvents => Object.fromEntries(Object.keys(events ?? {}).map((date) => [date, 'holiday' as const]));
