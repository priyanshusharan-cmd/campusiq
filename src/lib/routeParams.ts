import { isValid, parseISO } from 'date-fns';
import { toDateString } from '@/lib/schedule';

/** What expo-router gives a screen. Anyone can type a web address, so nothing here is trusted. */
export type RouteParams = Readonly<Record<string, string | string[] | undefined>>;

/** The first value of a param, or undefined when it is missing or blank. */
export function readParam(params: RouteParams, name: string): string | undefined {
  const value = params[name];
  const text = (Array.isArray(value) ? value[0] : value)?.trim();
  return text || undefined;
}

/** Whether text is a calendar date such as "2026-12-22". Rejects dates that do not exist, like 31 February. */
export function isRealDate(text: string | undefined): text is string {
  if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = parseISO(text);
  return isValid(date) && toDateString(date) === text;
}
