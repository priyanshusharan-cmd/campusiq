import { shiftDate } from './college';
import { getDayOfWeek, toDateString } from '@/lib/schedule';

export type PartOfDay = 'morning' | 'afternoon' | 'evening';
export type Week = 'this' | 'next';

export interface When {
  date?: string;
  week?: Week;
  /** Several days in a row, as in "for a week" or "the next 3 days". */
  days?: number;
  part?: PartOfDay;
  /** Minutes since midnight. */
  minute?: number;
  /** The question without the words above, so that their numbers are not taken for something else. */
  rest: string;
}

const MONTHS = 'jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec';
const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const WEEKDAY = /\b(?:(next|last|this|coming|on)\s+)?(mon(?:day)?|tue(?:s|sday)?|wed(?:s|nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b(?:'s)?/;
const DAY_FIRST = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTHS})[a-z]*\\b`);
const MONTH_FIRST = new RegExp(`\\b(${MONTHS})[a-z]*\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`);
const IN_NUMBERS = /\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/;
const CLOCK = /\b(?:at\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\b|\bat\s+(\d{1,2})(?:[:.](\d{2}))?\b(?!\.\d|\s*(?:%|percent|[cs]?gpa))/;
const SPAN = /\b(?:for|the next|next)\s+(?:(\d{1,2}) days|(?:a|1|the whole|a whole|the entire) week)\b/;
/** "At 2" means the afternoon: no class starts at 2 at night. */
const FIRST_MORNING_HOUR = 7;

/** The year that puts a day closest to today. */
function closestDate(day: number, month: number, today: string): string | undefined {
  const year = Number(today.slice(0, 4));
  const distance = (date: string) => Math.abs(new Date(date).getTime() - new Date(today).getTime());
  const options = [year - 1, year, year + 1].map((option) => new Date(option, month, day, 12)).filter((date) => date.getMonth() === month && date.getDate() === day).map(toDateString);
  return options.sort((a, b) => distance(a) - distance(b))[0];
}

/** The weekday on or after today, or on or before it when the question looks back. "Next" and "last" never mean today. */
function closestWeekday(name: string, word: string | undefined, today: string, looksBack: boolean): string {
  const wanted = WEEKDAYS.indexOf(name.slice(0, 3));
  const isBefore = word === 'last' || (looksBack && word !== 'next' && word !== 'coming');
  const distance = isBefore ? (getDayOfWeek(today) - wanted + 7) % 7 : (wanted - getDayOfWeek(today) + 7) % 7;
  const days = distance === 0 && (word === 'next' || word === 'last') ? 7 : distance;
  return shiftDate(today, isBefore ? -days : days);
}

function findDay(text: string, today: string, looksBack: boolean): { date?: string; match?: string } {
  const relative = /\b(day after tomorrow|day before yesterday|tomorrow|tmrw|tmr|yesterday|today|tonight)\b/.exec(text);
  if (relative) {
    const days = { 'day after tomorrow': 2, 'day before yesterday': -2, tomorrow: 1, tmrw: 1, tmr: 1, yesterday: -1, today: 0, tonight: 0 }[relative[1]] ?? 0;
    return { date: shiftDate(today, days), match: relative[0] };
  }
  const dayFirst = DAY_FIRST.exec(text);
  if (dayFirst) return { date: closestDate(Number(dayFirst[1]), MONTHS.split('|').indexOf(dayFirst[2]), today), match: dayFirst[0] };
  const monthFirst = MONTH_FIRST.exec(text);
  if (monthFirst) return { date: closestDate(Number(monthFirst[2]), MONTHS.split('|').indexOf(monthFirst[1]), today), match: monthFirst[0] };
  const inNumbers = IN_NUMBERS.exec(text);
  if (inNumbers) return { date: closestDate(Number(inNumbers[1]), Number(inNumbers[2]) - 1, today), match: inNumbers[0] };
  const weekday = WEEKDAY.exec(text);
  return weekday ? { date: closestWeekday(weekday[2], weekday[1], today, looksBack), match: weekday[0] } : {};
}

/** Reads the day, week and time out of a question in small letters. */
export function findDate(text: string, now: Date, looksBack = false): When {
  const today = toDateString(now);
  const { date, match } = findDay(text, today, looksBack);
  let rest = match ? text.replace(match, ' ') : text;

  const span = SPAN.exec(rest);
  if (span) rest = rest.replace(span[0], ' ');
  const days = span ? Number(span[1] ?? 7) : undefined;

  const clock = CLOCK.exec(rest);
  let minute = /\bnow\b/.test(rest) ? now.getHours() * 60 + now.getMinutes() : undefined;
  if (clock) {
    const half = clock[3];
    const typed = Number(clock[1] ?? clock[4]);
    const hour = half ? (typed % 12) + (half === 'pm' ? 12 : 0) : typed < FIRST_MORNING_HOUR ? typed + 12 : typed;
    if (hour < 24) {
      minute = hour * 60 + Number(clock[2] ?? clock[5] ?? 0);
      rest = rest.replace(clock[0], ' ');
    }
  }
  const part = /\b(morning|afternoon|evening)\b/.exec(rest)?.[1] as PartOfDay | undefined;
  const week = /\b(this|next) week\b/.exec(rest)?.[1] as Week | undefined;
  return { date, week, days, part, minute, rest };
}
