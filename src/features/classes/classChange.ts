import { subDays } from 'date-fns';
import { getDayOfWeek, hasClassEnded, toDateString } from '@/lib/schedule';
import type { ID, SemesterBounds, TimetableEntry } from '@/types';

/** From when a weekly class counts towards attendance. */
export type CountsFrom = 'semesterStart' | 'today';

interface ClassChange {
  data: Omit<TimetableEntry, 'id'>;
  countsFrom: CountsFrom;
  /** The class being edited. */
  editing?: TimetableEntry;
  now: Date;
  createId: () => ID;
}

/** Weeks that are over only matter for a class that is new on its weekday, in a semester that has begun. */
export function changesPastWeeks(day: number | undefined, editing: TimetableEntry | undefined, semester: SemesterBounds | null, today: string): boolean {
  const start = semester?.semesterStartDate;
  if (!start || start >= today || editing?.date) return false;
  return editing === undefined || editing.dayOfWeek !== day;
}

/**
 * The entries that take the place of the edited one, or the new entry.
 * A class that moves to another day from today on is split, so the weeks before keep their day and their marks.
 */
export function planClassChange({ data, countsFrom, editing, now, createId }: ClassChange): TimetableEntry[] {
  const today = toDateString(now);
  const startsOn = countsFrom === 'today' && !data.date ? today : undefined;
  if (!editing) return [{ ...data, id: createId(), startsOn }];

  const isMoved = startsOn !== undefined && !editing.date && editing.dayOfWeek !== data.dayOfWeek;
  const tookPlaceToday = getDayOfWeek(today) === editing.dayOfWeek && hasClassEnded(editing, today, now);
  const lastDay = tookPlaceToday ? today : toDateString(subDays(now, 1));
  const hasPast = editing.startsOn === undefined || editing.startsOn <= lastDay;
  if (!isMoved) return [{ ...editing, ...data }];
  if (!hasPast) return [{ ...editing, ...data, startsOn }];
  return [{ ...editing, endsOn: lastDay }, { ...data, id: createId(), startsOn }];
}
