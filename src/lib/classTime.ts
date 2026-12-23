import { subDays } from 'date-fns';
import { formatShortTime, formatTime } from '@/lib/dateUtils';
import { timeToMinutes, toDateString } from '@/lib/schedule';
import type { TimeSlot } from '@/types';

const MINUTES_PER_DAY = 24 * 60;
const DEFAULT_LENGTH = 60;
/** A longer gap means the old times were a mistake, so it is not worth keeping. */
const LONGEST_CLASS = 12 * 60;

export interface MinuteRange {
  start: number;
  end: number;
}

/**
 * A class in minutes after midnight. When the college day runs past midnight, the hours after it
 * count on from 24:00, so 1:00 AM comes after 11:00 PM.
 */
export function toMinuteRange(slot: TimeSlot, collegeHours: TimeSlot): MinuteRange {
  const opens = timeToMinutes(collegeHours.startTime);
  const closes = timeToMinutes(collegeHours.endTime);
  const start = timeToMinutes(slot.startTime);
  const end = timeToMinutes(slot.endTime);
  const isAfterMidnight = closes < opens && start < closes;
  const shift = isAfterMidnight ? MINUTES_PER_DAY : 0;
  return { start: start + shift, end: end + shift + (end < start ? MINUTES_PER_DAY : 0) };
}

/** The date a college day belongs to. After midnight, an overnight college is still on yesterday's classes. */
export function getCollegeDate(now: Date, collegeHours: TimeSlot): string {
  const opens = timeToMinutes(collegeHours.startTime);
  const closes = timeToMinutes(collegeHours.endTime);
  const isAfterMidnight = closes < opens && now.getHours() * 60 + now.getMinutes() < closes;
  return toDateString(isAfterMidnight ? subDays(now, 1) : now);
}

export const rangesOverlap = (a: MinuteRange, b: MinuteRange): boolean => a.start < b.end && b.start < a.end;

/** "09:30" for 570. Minutes past 24:00 wrap to the next morning. */
export function toTimeText(minutes: number): string {
  const wrapped = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`;
}

/** "9:00 – 10:00 AM", or "11:00 AM – 12:00 PM" when the halves of the day differ. */
export function formatTimeRange({ startTime, endTime }: TimeSlot): string {
  const start = formatTime(startTime);
  const end = formatTime(endTime);
  const samePeriod = start.slice(-2) === end.slice(-2);
  return `${samePeriod ? start.slice(0, -3) : start} – ${end}`;
}

/** "9:00 – 10:00", for lists and timelines where the order of the day is clear. */
export const formatShortTimeRange = ({ startTime, endTime }: TimeSlot): string => `${formatShortTime(startTime)} – ${formatShortTime(endTime)}`;

/** Moves the start of a class and keeps its length, or makes it an hour long when it had none. */
export function moveStart({ startTime, endTime }: TimeSlot, nextStart: string): TimeSlot {
  if (!nextStart) return { startTime: '', endTime };
  const length = startTime && endTime ? (timeToMinutes(endTime) - timeToMinutes(startTime) + MINUTES_PER_DAY) % MINUTES_PER_DAY : 0;
  const keptLength = length > 0 && length <= LONGEST_CLASS ? length : DEFAULT_LENGTH;
  return { startTime: nextStart, endTime: toTimeText(timeToMinutes(nextStart) + keptLength) };
}
