// CampusIQ — Attendance per subject
// Matches what a student marked with what the timetable scheduled.

import type { AttendanceRecord, AttendanceStatus, DayEvents, ID, Subject, SubjectAttendance, TimetableEntry } from '@/types';
import { getAttendanceStatus } from '@/types';
import { calcAttendancePercentage, calcCanMiss, calcNeedToAttend, getPastScheduledClasses } from './attendanceUtils';
import { getClassesOnDate, hasClassEnded, listClassesToDate, type ScheduleRules } from './schedule';

/** The saved data attendance is worked out from. */
export interface AttendanceSources {
  entries: TimetableEntry[];
  records: AttendanceRecord[];
  events: DayEvents;
  semester?: ScheduleRules['semester'];
  now?: Date;
}

/** One class on one date. */
export interface ClassSlot {
  dateStr: string;
  entryId: ID;
}

const slotKey = (dateStr: string, entryId: ID) => `${dateStr}|${entryId}`;

/**
 * Finds the record for each scheduled class, or undefined when it was never marked.
 *
 * Some records name no class, or one since deleted (re-importing a timetable gives every class a new
 * id). Each of those stands for one class on its date; otherwise that class would count twice, once as
 * the record and once as an unmarked class.
 */
function matchRecords<T extends ClassSlot>(slots: T[], records: AttendanceRecord[], entries: TimetableEntry[]) {
  const entryIds = new Set(entries.map((entry) => entry.id));
  const bySlot = new Map<string, AttendanceRecord>();
  const unlinkedByDate = new Map<string, AttendanceRecord[]>();
  for (const record of records) {
    if (record.timetableEntryId && entryIds.has(record.timetableEntryId)) {
      bySlot.set(slotKey(record.date, record.timetableEntryId), record);
    } else {
      unlinkedByDate.set(record.date, [...(unlinkedByDate.get(record.date) ?? []), record]);
    }
  }
  return slots.map((slot) => ({
    ...slot,
    record: bySlot.get(slotKey(slot.dateStr, slot.entryId)) ?? unlinkedByDate.get(slot.dateStr)?.shift(),
  }));
}

const recordsOf = (subjectId: ID, records: AttendanceRecord[]) => records.filter((record) => record.subjectId === subjectId);

/** The record that stands for one class, including one saved before the class had its current id. */
export function findClassRecord(
  subjectId: ID,
  { dateStr, entryId }: { dateStr: string; entryId?: ID },
  { entries, records }: Pick<AttendanceSources, 'entries' | 'records'>
): AttendanceRecord | undefined {
  const onDate = recordsOf(subjectId, records).filter((record) => record.date === dateStr);
  const exact = onDate.find((record) => record.timetableEntryId === entryId);
  if (exact || !entryId) return exact;
  const slots = getClassesOnDate(entries.filter((entry) => entry.subjectId === subjectId), dateStr)
    .map((entry) => ({ dateStr, entryId: entry.id }));
  return matchRecords(slots, onDate, entries).find((slot) => slot.entryId === entryId)?.record;
}

/** Classes that are over but were never marked. They count as attended. */
export function getUnmarkedClasses(
  subjectId: ID,
  { entries, records, events, semester, now }: AttendanceSources
): ClassSlot[] {
  const past = getPastScheduledClasses(
    subjectId, entries, events, semester?.semesterStartDate, semester?.semesterEndDate, now
  );
  return matchRecords(past, recordsOf(subjectId, records), entries)
    .filter(({ record }) => !record)
    .map(({ dateStr, entryId }) => ({ dateStr, entryId }));
}

export function summarizeSubjectAttendance(
  subject: Subject,
  defaultTarget: number,
  sources: AttendanceSources
): SubjectAttendance {
  const records = recordsOf(subject.id, sources.records);
  const count = (status: AttendanceStatus) => records.filter((record) => record.status === status).length;

  const assumed = getUnmarkedClasses(subject.id, sources).length;
  const present = count('present') + assumed;
  const absent = count('absent');
  const totalClasses = present + absent;
  const target = subject.attendanceTarget ?? defaultTarget;
  const percentage = calcAttendancePercentage(present, totalClasses);

  return {
    subjectId: subject.id,
    subjectName: subject.name,
    subjectShortName: subject.shortName,
    subjectColor: subject.color,
    totalClasses,
    present,
    absent,
    cancelled: count('cancelled'),
    holiday: count('holiday'),
    assumed,
    percentage,
    target,
    canMiss: calcCanMiss(present, totalClasses, target),
    needToAttend: calcNeedToAttend(present, totalClasses, target),
    status: getAttendanceStatus(percentage, target),
  };
}

export interface OverallAttendance {
  present: number;
  absent: number;
  total: number;
  /** Classes in `present` that were never marked. */
  assumed: number;
  percentage: number;
  target: number;
  canMiss: number;
  needToAttend: number;
}

export function summarizeOverallAttendance(subjects: SubjectAttendance[], target: number): OverallAttendance {
  const sum = (field: 'present' | 'absent' | 'assumed') => subjects.reduce((total, subject) => total + subject[field], 0);
  const present = sum('present');
  const absent = sum('absent');
  const total = present + absent;
  return {
    present,
    absent,
    total,
    assumed: sum('assumed'),
    percentage: calcAttendancePercentage(present, total),
    target,
    canMiss: calcCanMiss(present, total, target),
    needToAttend: calcNeedToAttend(present, total, target),
  };
}

/** `assumed` is a class that is over but was never marked. */
export type HistoryStatus = AttendanceStatus | 'assumed';

export interface HistoryClass {
  date: string;
  entryId: ID;
  status: HistoryStatus;
}

/** What an unmarked class counts as on its date. An exam day cancels the class. */
function getUnmarkedStatus(date: string, events: DayEvents): HistoryStatus {
  if (events[date] === 'holiday') return 'holiday';
  return events[date] === 'exam' ? 'cancelled' : 'assumed';
}

/** The last `limit` scheduled classes of a subject, oldest first. A class today appears once it is marked or over. */
export function getRecentHistory(
  subjectId: ID,
  { entries, records, events, semester, now = new Date() }: AttendanceSources,
  limit: number
): HistoryClass[] {
  const subjectEntries = entries.filter((entry) => entry.subjectId === subjectId);
  const slots = listClassesToDate(subjectEntries, now, { semester })
    .map(({ date, entry }) => ({ dateStr: date, entryId: entry.id, hasEnded: hasClassEnded(entry, date, now) }));

  return matchRecords(slots, recordsOf(subjectId, records), entries)
    .filter(({ record, hasEnded }) => record || hasEnded)
    .map(({ dateStr, entryId, record }) => ({
      date: dateStr,
      entryId,
      status: record?.status ?? getUnmarkedStatus(dateStr, events),
    }))
    .slice(-limit);
}
