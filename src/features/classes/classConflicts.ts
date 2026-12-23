import { getDayOfWeek, isOngoing } from '@/lib/schedule';
import type { AttendanceRecord, DayOfWeek, ID, TimeSlot, TimetableEntry } from '@/types';
import { rangesOverlap, toMinuteRange } from '@/lib/classTime';

/** When a class happens: every week on a weekday, or once on a date. */
export type ClassTiming = TimeSlot & ({ dayOfWeek: DayOfWeek; date?: undefined } | { date: string });

interface ConflictSources {
  /** This semester's classes only. Students cannot see older ones, so those must not get in the way. */
  entries: readonly TimetableEntry[];
  records: readonly AttendanceRecord[];
  collegeHours: TimeSlot;
  today: string;
  /** The class being edited. */
  editingId?: ID;
}

const isCalledOff = (entryId: ID, date: string, records: readonly AttendanceRecord[]): boolean =>
  records.some((record) => record.timetableEntryId === entryId && record.date === date && (record.status === 'cancelled' || record.status === 'holiday'));

/** The date two classes would share, "weekly" when they meet every week, or null when they never do. */
function getSharedDay(timing: ClassTiming, entry: TimetableEntry, today: string): string | null {
  if (timing.date !== undefined) {
    const takesPlace = entry.date ? entry.date === timing.date : entry.dayOfWeek === getDayOfWeek(timing.date);
    return takesPlace ? timing.date : null;
  }
  if (!entry.date) return entry.dayOfWeek === timing.dayOfWeek ? 'weekly' : null;
  // A one-off class that is already over cannot clash with next week's classes.
  return entry.date >= today && getDayOfWeek(entry.date) === timing.dayOfWeek ? entry.date : null;
}

/** The first saved class that would run at the same time on a day both take place. */
export function findConflict(timing: ClassTiming, { entries, records, collegeHours, today, editingId }: ConflictSources): TimetableEntry | undefined {
  const range = toMinuteRange(timing, collegeHours);
  return entries.find((entry) => {
    if (entry.id === editingId || !isOngoing(entry) || !rangesOverlap(range, toMinuteRange(entry, collegeHours))) return false;
    const day = getSharedDay(timing, entry, today);
    if (day === null) return false;
    if (day === 'weekly') return true;
    return !isCalledOff(entry.id, day, records) && !(editingId && isCalledOff(editingId, day, records));
  });
}
