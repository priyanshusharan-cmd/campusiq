import { addDays, parseISO, startOfDay } from 'date-fns';
import { calcCanMiss, simulateAttending } from '@/lib/attendanceUtils';
import { getWeather, type Weather } from '@/lib/forecast';
import { getClassesOnDate, hasClassEnded, toDateString, type ClassOccurrence } from '@/lib/schedule';
import { findClassRecord, type AttendanceSources } from '@/lib/subjectAttendance';
import type { SubjectAttendance } from '@/types';

/** Stops the search when a semester has no end date. */
const MAX_DAYS_AHEAD = 300;

/** The next classes of a subject that are not counted yet, soonest first. Marked classes are counted already. */
export function listUpcomingClasses(subjectId: string, sources: AttendanceSources, limit: number): ClassOccurrence[] {
  const { semester, events, now = new Date() } = sources;
  const entries = sources.entries.filter((entry) => entry.subjectId === subjectId);
  const upcoming: ClassOccurrence[] = [];
  for (let ahead = 0; ahead <= MAX_DAYS_AHEAD && upcoming.length < limit; ahead++) {
    const date = toDateString(addDays(startOfDay(now), ahead));
    const open = getClassesOnDate(entries, date, { semester, events })
      .filter((entry) => !hasClassEnded(entry, date, now) && !findClassRecord(subjectId, { dateStr: date, entryId: entry.id }, sources));
    upcoming.push(...open.map((entry) => ({ date, entry })));
  }
  return upcoming.slice(0, limit);
}

export interface ForecastStep {
  date: string;
  entryId: string;
  /** Attendance after going to this class and every one before it. */
  percentage: number;
  weather: Weather;
}

export interface Recovery {
  /** The classes to attend, in order. */
  steps: ForecastStep[];
  /** False when the semester has too few classes left to reach the target. */
  reachesTarget: boolean;
}

/** What attending each of the next classes does for a subject below its target. Null when it is not below, or cannot recover. */
export function forecastRecovery(attendance: SubjectAttendance, sources: AttendanceSources): Recovery | null {
  const { subjectId, present, totalClasses, target, needToAttend } = attendance;
  if (totalClasses === 0 || needToAttend === 0 || !Number.isFinite(needToAttend)) return null;

  const steps = listUpcomingClasses(subjectId, sources, needToAttend).map(({ date, entry }, index) => {
    const { newPercentage: percentage, newPresent, newTotal } = simulateAttending(present, totalClasses, index + 1);
    const weather = getWeather({ percentage, target, totalClasses: newTotal, canMiss: calcCanMiss(newPresent, newTotal, target), needToAttend: needToAttend - index - 1 });
    return { date, entryId: entry.id, percentage, weather };
  });
  return { steps, reachesTarget: steps.length === needToAttend };
}
