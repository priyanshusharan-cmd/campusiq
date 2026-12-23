import { addDays, format, isToday, isTomorrow, isValid, isYesterday, parseISO, startOfWeek } from 'date-fns';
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
