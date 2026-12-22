// Campora — Shared Time Utilities
// Reusable time parsing and formatting logic used by create-class, create-lab, create-extra-class

import { format } from 'date-fns';

export { timeToMinutes } from '@/lib/schedule';

/**
 * Handles time input text changes with auto-colon insertion.
 * AM and PM are kept: without them "2:30 PM" would be saved as 2:30 in the morning.
 */
export function handleTimeInputChange(text: string, currentVal: string): string {
  const cleaned = text.replace(/[^0-9:apm ]/gi, '');
  const isTyping = text.length >= currentVal.length;
  return isTyping && /^\d{2}$/.test(cleaned) ? `${cleaned}:` : cleaned;
}

/**
 * Parses a time string (e.g., "10:30 AM") into a Date object and formatted string.
 * Returns null if parsing fails.
 */
export function parseTimeInput(text: string): Date | null {
  if (!text) return null;
  const match = text.trim().match(/^(\d{1,2}):?(\d{2})?\s*([AP]M)?$/i);
  if (!match) return null;
  let [, hStr, mStr, ampm] = match;
  let h = parseInt(hStr, 10);
  let m = parseInt(mStr || '0', 10);
  if (h > 23 || m > 59) return null; // setHours would roll 25:00 or 9:75 over into another time
  if (ampm) {
    ampm = ampm.toUpperCase();
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
  }
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

/**
 * Formats a Date object into a display time string (e.g., "10:30 AM").
 */
export function formatTime(time: Date | null): string {
  return time ? format(time, 'hh:mm a') : '';
}

/**
 * Day name to DayOfWeek index mapping.
 */
export const DAY_MAP: Record<string, number> = {
  'Monday': 0,
  'Tuesday': 1,
  'Wednesday': 2,
  'Thursday': 3,
  'Friday': 4,
  'Saturday': 5,
  'Sunday': 6,
};

export const DAY_OPTIONS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * Handles time input blur to set Date object and format string.
 */
export const handleTimeBlur = (text: string, setDate: (d: Date) => void, setInput: (s: string) => void) => {
  const parsed = parseTimeInput(text);
  if (parsed) {
    const d = new Date();
    d.setHours(parsed.getHours(), parsed.getMinutes(), 0, 0);
    setDate(d);
    setInput(formatTime(d));
  }
};
