import type { TimeSlot } from '@/types';
import { timeToMinutes } from '@/lib/schedule';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export type TimingErrors = Partial<Record<keyof TimeSlot, string>>;

export function validateCollegeTimings({ startTime, endTime }: TimeSlot): TimingErrors {
  const errors: TimingErrors = {};
  if (!TIME.test(startTime)) errors.startTime = 'Choose when the day starts.';
  if (!TIME.test(endTime)) errors.endTime = 'Choose when the day ends.';
  if (!errors.startTime && !errors.endTime && startTime === endTime) errors.endTime = 'The day must end at a different time than it starts.';
  return errors;
}

/** A college day that ends the next morning, such as 6 PM to 1 AM. */
export const runsPastMidnight = ({ startTime, endTime }: TimeSlot) => timeToMinutes(endTime) < timeToMinutes(startTime);
