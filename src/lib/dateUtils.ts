// Campora — Date Utilities

import { addDays, differenceInCalendarDays, differenceInHours, differenceInMinutes, format, formatDistanceStrict, isBefore, isToday, isTomorrow, isValid, isYesterday, parseISO, startOfDay, startOfWeek } from 'date-fns';
import { timeToMinutes, toDateString } from './schedule';

/** "Today", "Tomorrow" or "25 Dec". Earlier versions could save an unreadable date, which must not crash a list. */
export function formatDate(dateStr: string): string {
  const date = parseISO(dateStr);
  if (!isValid(date)) return 'No date';
  if (isToday(date)) return 'Today';
  if (isTomorrow(date)) return 'Tomorrow';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'd MMM');
}

/** "Mon 26 Jun". */
export function formatDateShort(dateStr: string): string {
  const date = parseISO(dateStr);
  return isValid(date) ? format(date, 'EEE d MMM') : 'No date';
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

// Get today's date string
export function getTodayString(): string {
  return toDateString(new Date());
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
