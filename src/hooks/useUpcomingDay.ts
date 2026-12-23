import { addDays, parseISO } from 'date-fns';
import { getClassesOnDate, toDateString } from '@/lib/schedule';
import { useActiveSubjects, useProfileStore, useTimetableStore, withSubjects } from '@/stores';
import type { TimetableEntryWithSubject } from '@/types';

const DAYS_AHEAD = 7;

export interface UpcomingDay {
  date: string;
  classes: TimetableEntryWithSubject[];
}

/** The next day with classes after today, within a week. */
export function useUpcomingDay(today: string): UpcomingDay | null {
  const entries = useTimetableStore((s) => s.entries);
  const events = useTimetableStore((s) => s.events);
  const semester = useProfileStore((s) => s.profile);
  const subjects = useActiveSubjects();

  const days = Array.from({ length: DAYS_AHEAD }, (_, index) => toDateString(addDays(parseISO(today), index + 1)));
  for (const date of days) {
    const classes = withSubjects(getClassesOnDate(entries, date, { semester, events }), subjects);
    if (classes.length > 0) return { date, classes };
  }
  return null;
}
