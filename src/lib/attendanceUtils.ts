// CampusIQ — Attendance calculations

import { DEFAULTS } from '@/constants';
import type { DayEvents, ID, TimetableEntry } from '@/types';
import * as pure from './pureAttendanceUtils';
import { hasClassEnded, listClassesToDate } from './schedule';

/** Percentage to two decimals. No classes yet counts as 100. */
export function calcAttendancePercentage(present: number, total: number): number {
  if (total === 0) return 100;
  return Math.round((present / total) * 10000) / 100;
}

/** How many more classes can be missed while staying at or above the target. */
export function calcCanMiss(present: number, total: number, target: number = DEFAULTS.attendanceTarget): number {
  return pure.calcCanMiss(present, total, target);
}

/** How many classes in a row must be attended to reach the target. */
export function calcNeedToAttend(present: number, total: number, target: number = DEFAULTS.attendanceTarget): number {
  return pure.calcNeedToAttend(present, total, target);
}

export function simulateAttendance(
  present: number,
  total: number,
  missCount: number
): { newPercentage: number; newTotal: number; newPresent: number } {
  const newTotal = total + missCount;
  const newPresent = present;
  const newPercentage = calcAttendancePercentage(newPresent, newTotal);
  return { newPercentage, newTotal, newPresent };
}

export function simulateAttending(
  present: number,
  total: number,
  attendCount: number
): { newPercentage: number; newTotal: number; newPresent: number } {
  const newTotal = total + attendCount;
  const newPresent = present + attendCount;
  const newPercentage = calcAttendancePercentage(newPresent, newTotal);
  return { newPercentage, newTotal, newPresent };
}

/**
 * - `new`: no classes counted yet
 * - `safe`: two or more misses left
 * - `last`: exactly one miss left
 * - `locked`: at or above the target, but the next miss goes below it
 * - `recover`: below the target
 */
export type SkipKind = 'safe' | 'last' | 'recover' | 'locked' | 'new';

export interface SkipVerdict {
  kind: SkipKind;
  /** Infinity for a 0% target. */
  canMiss: number;
  /** Infinity when the target can no longer be reached. */
  needToAttend: number;
  /** Not meaningful while `kind` is `new`. */
  percentage: number;
  /** The percentage after missing one more class. */
  ifSkipped: number;
}

export interface AttendanceCount {
  present: number;
  total: number;
  target: number;
}

function getSkipKind(total: number, canMiss: number, needToAttend: number): SkipKind {
  if (total === 0) return 'new';
  if (needToAttend > 0) return 'recover';
  if (canMiss === 0) return 'locked';
  return canMiss === 1 ? 'last' : 'safe';
}

/** The answer to "can I skip the next class?". */
export function getSkipVerdict({ present, total, target }: AttendanceCount): SkipVerdict {
  const canMiss = calcCanMiss(present, total, target);
  const needToAttend = calcNeedToAttend(present, total, target);
  return {
    kind: getSkipKind(total, canMiss, needToAttend),
    canMiss,
    needToAttend,
    percentage: calcAttendancePercentage(present, total),
    ifSkipped: calcAttendancePercentage(present, total + 1),
  };
}

const countClasses = (count: number) => (count === 1 ? '1 class' : `${count} classes`);

export function getAttendanceInsight(
  present: number,
  total: number,
  target: number = DEFAULTS.attendanceTarget
): string {
  const { kind, canMiss, needToAttend, percentage } = getSkipVerdict({ present, total, target });

  switch (kind) {
    case 'new':
      return 'No classes counted yet.';
    case 'recover':
      return Number.isFinite(needToAttend)
        ? `You are at ${percentage}%. Attend the next ${countClasses(needToAttend)} to reach ${target}%.`
        : `You are at ${percentage}%. You can no longer reach ${target}%, so every class counts.`;
    case 'locked':
      return `You are at ${percentage}%. Missing the next class takes you below ${target}%.`;
    case 'last':
    case 'safe':
      return Number.isFinite(canMiss)
        ? `You are at ${percentage}%. You can miss ${countClasses(canMiss)} and stay at or above ${target}%.`
        : `You are at ${percentage}%. Your target is ${target}%, so there is no limit on misses.`;
  }
}

/** Classes of a subject that are over, from the semester start. Holidays and exam days are left out. */
export function getPastScheduledClasses(
  subjectId: ID,
  timetableEntries: TimetableEntry[],
  events: DayEvents,
  semesterStartDate?: string,
  semesterEndDate?: string,
  now: Date = new Date()
): { dateStr: string; entryId: ID }[] {
  const subjectEntries = timetableEntries.filter((entry) => entry.subjectId === subjectId);
  return listClassesToDate(subjectEntries, now, { semester: { semesterStartDate, semesterEndDate }, events })
    .filter(({ date, entry }) => hasClassEnded(entry, date, now))
    .map(({ date, entry }) => ({ dateStr: date, entryId: entry.id }));
}
