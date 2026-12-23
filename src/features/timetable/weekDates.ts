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

/** "21 – 27 Dec", or "28 Dec – 3 Jan" across two months. Adds the year when it is not this one. */
export function formatWeek(dates: readonly string[], today: string): string {
  const first = dates[0];
  const last = dates[dates.length - 1];
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  const sameYear = last.slice(0, 4) === today.slice(0, 4);
  return `${format(parseISO(first), sameMonth ? 'd' : 'd MMM')} – ${format(parseISO(last), sameYear ? 'd MMM' : 'd MMM yyyy')}`;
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
