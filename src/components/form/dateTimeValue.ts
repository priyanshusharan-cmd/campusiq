import { format, isValid, parse } from 'date-fns';

export type DateTimeMode = 'date' | 'time';

/** Dates are stored as "2026-12-22" and times as "09:00", both in local time. */
const STORED: Record<DateTimeMode, string> = { date: 'yyyy-MM-dd', time: 'HH:mm' };
const SHOWN: Record<DateTimeMode, string> = { date: 'EEE, d MMM yyyy', time: 'h:mm a' };

export function toDate(mode: DateTimeMode, value: string): Date | null {
  const date = parse(value, STORED[mode], new Date());
  return isValid(date) ? date : null;
}

export const toStored = (mode: DateTimeMode, date: Date): string => format(date, STORED[mode]);

/** `isNarrow` leaves the weekday out. */
export function toShown(mode: DateTimeMode, value: string, isNarrow = false): string {
  const date = toDate(mode, value);
  return date ? format(date, mode === 'date' && isNarrow ? 'd MMM yyyy' : SHOWN[mode]) : '';
}

export interface DateTimeFieldProps {
  mode: DateTimeMode;
  label: string;
  /** Stored value, or an empty string when nothing is chosen. */
  value: string;
  onChange: (value: string) => void;
  /** Shares its line with another field. */
  isNarrow?: boolean;
  required?: boolean;
  hint?: string;
  error?: string;
  /** Stored date limits. Ignored for times. */
  min?: string;
  max?: string;
}
