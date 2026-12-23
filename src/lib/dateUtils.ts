// Campora — Date Utilities

import { addDays, differenceInCalendarDays, differenceInHours, differenceInMinutes, format, formatDistanceStrict, isBefore, isToday, isTomorrow, isValid, isYesterday, parseISO, startOfDay, startOfWeek } from 'date-fns';
import { timeToMinutes, toDateString } from './schedule';

// Get time-aware greeting
export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  if (hour < 21) return 'Good Evening';
  return 'Good Night';
}

// Get contextual subtitle based on time of day
export function getGreetingSubtitle(): string {
  const hour = new Date().getHours();
  if (hour < 9) return "Let's make today productive.";
  if (hour < 12) return 'Stay focused. You got this!';
  if (hour < 14) return 'Halfway through the day!';
  if (hour < 17) return 'Keep the momentum going.';
  if (hour < 21) return 'Great work today!';
  return 'Rest well. Tomorrow awaits.';
}

// Get emoji for greeting
export function getGreetingEmoji(): string {
  const hour = new Date().getHours();
  if (hour < 12) return '👋';
  if (hour < 17) return '☀️';
  if (hour < 21) return '🌆';
  return '🌙';
}

/** "Today", "Tomorrow" or "25 Dec". Earlier versions could save an unreadable date, which must not crash a list. */
export function formatDate(dateStr: string): string {
  const date = parseISO(dateStr);
  if (!isValid(date)) return 'No date';
  if (isToday(date)) return 'Today';
  if (isTomorrow(date)) return 'Tomorrow';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'd MMM');
}

export function formatDateFull(dateStr: string): string {
  const date = parseISO(dateStr);
  return isValid(date) ? format(date, 'd MMMM yyyy') : 'No date';
}

/** "Mon 26 Jun". */
export function formatDateShort(dateStr: string): string {
  const date = parseISO(dateStr);
  return isValid(date) ? format(date, 'EEE d MMM') : 'No date';
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** "Today", "Tomorrow", "in 3 days" or "2 days ago". Close times today are given in hours or minutes. */
export function getRelativeTime(dateStr: string, now: Date = new Date()): string {
  const date = parseISO(dateStr);
  const days = differenceInCalendarDays(date, now);

  if (days === 0 && DATE_ONLY.test(dateStr)) return 'Today';
  if (isBefore(date, now)) return formatDistanceStrict(date, now, { addSuffix: true });
  if (days === 0) {
    const hours = differenceInHours(date, now);
    return hours === 0 ? `in ${differenceInMinutes(date, now)} min` : `in ${hours}h`;
  }
  if (days === 1) return 'Tomorrow';
  if (days < 7) return `in ${days} days`;
  return format(date, 'd MMM');
}

/**
 * Time left until an exam. With only a date, `days` counts calendar days and the exam stays upcoming
 * for the whole day. With a start time ("09:00") the countdown runs to that minute.
 */
export function getCountdown(
  dateStr: string,
  startTime?: string,
  now: Date = new Date()
): { days: number; hours: number; minutes: number; isPast: boolean } {
  const past = { days: 0, hours: 0, minutes: 0, isPast: true };
  const date = parseISO(dateStr);
  if (!startTime) {
    const days = differenceInCalendarDays(date, now);
    return days < 0 ? past : { days, hours: 0, minutes: 0, isPast: false };
  }

  const startsAt = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, timeToMinutes(startTime));
  if (startsAt < now) return past;
  const totalMinutes = differenceInMinutes(startsAt, now);
  return {
    days: Math.floor(totalMinutes / (60 * 24)),
    hours: Math.floor((totalMinutes % (60 * 24)) / 60),
    minutes: totalMinutes % 60,
    isPast: false,
  };
}

// Get today's date string
export function getTodayString(): string {
  return toDateString(new Date());
}

// Get current day of week (0=Mon, 5=Sat)
export function getCurrentDayOfWeek(): number {
  const day = new Date().getDay();
  // Convert from JS (0=Sun) to our format (0=Mon)
  return day === 0 ? 6 : day - 1;
}

// Get current time as "HH:mm"
export function getCurrentTime(): string {
  return format(new Date(), 'HH:mm');
}

// Format time from "HH:mm" to "h:mm AM"
export function formatTime(time: string): string {
  const totalMinutes = timeToMinutes(time);
  const hours = Math.floor(totalMinutes / 60);
  const period = hours >= 12 ? 'PM' : 'AM';
  return `${hours % 12 || 12}:${String(totalMinutes % 60).padStart(2, '0')} ${period}`;
}

/** "14:00" as "2:00", for lists where the order makes morning or afternoon obvious. */
export function formatShortTime(time: string): string {
  return formatTime(time).split(' ')[0];
}

/** Whether `now` is inside a time range, which may run past midnight. */
export function isTimeInRange(startTime: string, endTime: string, now: string = getCurrentTime()): boolean {
  const [start, end, minute] = [startTime, endTime, now].map(timeToMinutes);
  return end < start ? minute >= start || minute < end : minute >= start && minute < end;
}

// Check if a time is in the past for today
export function isTimePast(time: string, now: string = getCurrentTime()): boolean {
  return timeToMinutes(now) > timeToMinutes(time);
}

// Get week dates (Mon-Sun)
export function getWeekDates(referenceDate: Date = new Date()): Date[] {
  const monday = startOfWeek(referenceDate, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

// Check if a date string is overdue
export function isOverdue(dateStr: string): boolean {
  return isBefore(startOfDay(parseISO(dateStr)), startOfDay(new Date()));
}

// Get due urgency color. Counts calendar days, so work due tomorrow is never "today".
export function getDueUrgency(dateStr: string, now: Date = new Date()): 'danger' | 'warning' | 'info' | 'success' {
  const days = differenceInCalendarDays(parseISO(dateStr), now);
  if (days <= 0) return 'danger';
  if (days <= 2) return 'warning';
  if (days <= 7) return 'info';
  return 'success';
}
