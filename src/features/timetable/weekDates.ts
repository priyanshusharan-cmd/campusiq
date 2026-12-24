import { addDays, format, parseISO, startOfWeek } from 'date-fns';
import { toDateString } from '@/lib/schedule';

/** 0 is Monday and 1 is Sunday, as saved in settings. */
type WeekStart = 0 | 1;

/** The seven dates of the week that contains `date`. */
export function getWeekDates(date: string, weekStartsOn: WeekStart): string[] {
  const first = startOfWeek(parseISO(date), { weekStartsOn: weekStartsOn === 1 ? 0 : 1 });
  return Array.from({ length: 7 }, (_, index) => toDateString(addDays(first, index)));
}

export const shiftDate = (date: string, days: number): string => toDateString(addDays(parseISO(date), days));

/** "November", or "November – December" when the dates are in both. Adds the year when it is not this one. */
export function formatMonths(dates: readonly string[], today: string): string {
  const last = dates[dates.length - 1];
  const [from, to] = [dates[0], last].map((date) => format(parseISO(date), 'MMMM'));
  const months = from === to ? to : `${from} – ${to}`;
  return last.slice(0, 4) === today.slice(0, 4) ? months : `${months} ${last.slice(0, 4)}`;
}

const isWeekend = (date: string): boolean => [0, 6].includes(parseISO(date).getDay());

interface WeekDay {
  date: string;
  isToday: boolean;
  event?: unknown;
  classes: readonly unknown[];
}

/** Leaves out a Saturday or Sunday with nothing on it, so the other days get more room. `selected` always stays. */
export function hideFreeWeekend<Day extends WeekDay>(days: readonly Day[], selected: string): Day[] {
  return days.filter(({ date, isToday, event, classes }) => !isWeekend(date) || isToday || date === selected || event !== undefined || classes.length > 0);
}
