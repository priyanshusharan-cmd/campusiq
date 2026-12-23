import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import type { SkyMode } from '@/components/sky';
import { formatShortTime, formatTime } from '@/lib/dateUtils';
import { timeToMinutes, type DayStatus } from '@/lib/schedule';
import type { DayEvent, TimetableEntryWithSubject } from '@/types';
import type { UpcomingDay } from '@/hooks/useUpcomingDay';

export interface Headline {
  title: string;
  detail: string;
}

interface DayContext {
  now: Date;
  status: DayStatus<TimetableEntryWithSubject>;
  totalToday: number;
  event?: DayEvent;
  upcoming: UpcomingDay | null;
}

/** Up to this many minutes ahead, counting down is clearer than a clock time. */
const COUNTDOWN_LIMIT = 90;

const inRoom = (room: string) => (room.trim() ? `, ${room.trim()}` : '');

/** Non-breaking spaces keep the number and its unit on one line. */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return minutes === 1 ? '1\u00a0minute' : `${minutes}\u00a0minutes`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours}\u00a0h` : `${hours}\u00a0h\u00a0${rest}\u00a0min`;
}

export function describeDay(date: string, now: Date): string {
  const day = parseISO(date);
  const daysAhead = differenceInCalendarDays(day, now);
  if (daysAhead === 0) return 'Today';
  if (daysAhead === 1) return 'Tomorrow';
  return format(day, daysAhead < 7 ? 'EEEE' : 'EEE d MMM');
}

function describeUpcoming({ upcoming, now }: Pick<DayContext, 'upcoming' | 'now'>): string {
  if (!upcoming) return 'No more classes this week';
  return `${describeDay(upcoming.date, now)} starts at ${formatTime(upcoming.classes[0].startTime)}`;
}

/** The first thing a student reads: what is happening, or what comes next. */
export function getHeadline(context: DayContext): Headline {
  const { status, totalToday, event } = context;
  const { current, next, minutesLeft, minutesToNext } = status;

  if (event === 'holiday') return { title: "It's a holiday", detail: describeUpcoming(context) };
  if (event === 'exam') return { title: 'Exam day', detail: `No classes today. ${describeUpcoming(context)}` };
  if (current && minutesLeft !== null) {
    return { title: `${current.subjectName} now`, detail: `Ends in ${formatMinutes(minutesLeft)}${inRoom(current.room)}` };
  }
  if (next && minutesToNext !== null) {
    const startsAt = formatTime(next.startTime);
    return minutesToNext <= COUNTDOWN_LIMIT
      ? { title: `${next.subjectName} in\u00a0${formatMinutes(minutesToNext)}`, detail: `${formatShortTime(next.startTime)}${inRoom(next.room)}` }
      : { title: `${next.subjectName} at ${startsAt}`, detail: `In ${formatMinutes(minutesToNext)}${inRoom(next.room)}` };
  }
  return { title: totalToday > 0 ? 'Done for today' : 'No classes today', detail: describeUpcoming(context) };
}

export function getSkyMode(now: Date): SkyMode {
  const hour = now.getHours();
  if (hour < 6 || hour >= 19) return 'night';
  return hour >= 17 ? 'evening' : 'day';
}

export interface SunPosition {
  sun: number;
  stops: number[];
}

/** Half an hour of sky before the first class and after the last one. */
const MARGIN_MINUTES = 30;

/** Places the sun and each class start along the college day, from 0 to 1. Null without classes. */
export function getSunPosition(classes: readonly TimetableEntryWithSubject[], now: Date): SunPosition | null {
  if (classes.length === 0) return null;
  const starts = classes.map(({ startTime }) => timeToMinutes(startTime));
  const first = Math.min(...starts) - MARGIN_MINUTES;
  const last = Math.max(...classes.map(({ endTime }) => timeToMinutes(endTime)), ...starts) + MARGIN_MINUTES;
  const place = (minute: number) => Math.max(0, Math.min(1, (minute - first) / (last - first)));
  return { sun: place(now.getHours() * 60 + now.getMinutes()), stops: starts.map(place) };
}
