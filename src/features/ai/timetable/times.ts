import { toTimeText } from '@/lib/classTime';

/** One period of the college day, in minutes after midnight. */
export interface Period {
  start: number;
  end: number;
}

const HALF_DAY = 12 * 60;
/** Classes without AM or PM start between 7 in the morning and 6 in the evening. */
const EARLIEST_HOUR = 7;
/** A longer period means that a time was misread. */
const LONGEST_PERIOD = 4 * 60;

interface PrintedTime {
  minutes: number;
  /** AM or PM is printed, or the hour is above 12, so there is nothing to work out. */
  isExact: boolean;
}

const TIME = /(\d{1,2})(?:\s*[:.]\s*(\d{2}))?\s*([ap])?(?:\.?m\b\.?)?/gi;
/** "9-10" and "9 to 10". A single number is the number of a period, not a time. */
const HOURS_ONLY = /^\D*\d{1,2}\s*(?:-|–|to)\s*\d{1,2}\D*$/i;

/** Finds times such as "8.55", "09:00 AM", "0900" and the hours in "9-10". */
function findTimes(label: string): PrintedTime[] {
  const text = label.replace(/\b(\d{2})(\d{2})\b/g, '$1:$2');
  return [...text.matchAll(TIME)]
    .filter(([, hour, minute, half]) => (minute !== undefined || half !== undefined || HOURS_ONLY.test(text)) && Number(hour) <= 23 && Number(minute ?? 0) <= 59)
    .map(([, hour, minute = '0', half]) => ({
      minutes: (Number(hour) > 12 ? Number(hour) : (Number(hour) % 12) + (half?.toLowerCase() === 'p' ? 12 : 0)) * 60 + Number(minute),
      isExact: half !== undefined || Number(hour) > 12,
    }));
}

/** The first moment on the clock at or after `earliest`. Printed times rarely say AM or PM, but they always move forward. */
const moveForward = ({ minutes, isExact }: PrintedTime, earliest: number): number => (!isExact && minutes < earliest ? minutes + HALF_DAY : minutes);

/**
 * The periods of a header such as "8.00-8.55 | 8.55-9.50 | 12:10-01:05", in order.
 * A period that cannot be read is filled in from its neighbours, or stays null.
 */
export function readPeriods(header: readonly string[]): (Period | null)[] {
  let clock = EARLIEST_HOUR * 60;
  const periods = header.map((label): Partial<Period> | null => {
    const [first, second] = findTimes(label);
    if (!first) return null;
    const start = moveForward(first, clock);
    const end = second ? moveForward(second, start + 1) : undefined;
    // A misread time must not push every later period into the evening.
    if (start < clock || start >= 24 * 60 || (end !== undefined && (end <= start || end - start > LONGEST_PERIOD))) return null;
    clock = end ?? start;
    return { start, end };
  });

  return periods.map((period, index) => {
    const start = period?.start ?? periods[index - 1]?.end;
    const end = period?.end ?? periods[index + 1]?.start;
    return start !== undefined && end !== undefined && end > start && end - start <= LONGEST_PERIOD ? { start, end } : null;
  });
}

export const formatPeriod = ({ start, end }: Period) => ({ start: toTimeText(start), end: toTimeText(end) });
