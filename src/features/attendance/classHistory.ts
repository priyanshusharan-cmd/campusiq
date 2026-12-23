import type { DayMark } from '@/components/ui';
import { compareByStartTime, getClassesOnDate } from '@/lib/schedule';
import { findClassRecord, getRecentHistory, summarizeSubjectAttendance, type AttendanceSources, type HistoryStatus } from '@/lib/subjectAttendance';
import type { AttendanceRecord, ClassType, DayEvents, Subject, SubjectAttendance, TimetableEntry } from '@/types';

/** A class that counts towards a subject, or was called off. */
export interface PastClass {
  key: string;
  date: string;
  status: HistoryStatus;
  type: ClassType;
  /** Missing when the class has since been removed from the timetable. */
  entry?: TimetableEntry;
  /** Kept after the class is removed, because its mark still carries it. */
  entryId?: string;
  /** Missing when nobody marked the class. */
  recordId?: string;
}

const compareNewestFirst = (a: PastClass, b: PastClass) =>
  b.date.localeCompare(a.date) || (a.entry && b.entry ? compareByStartTime(b.entry, a.entry) : 0);

/**
 * Every class behind a subject's percentage, newest first: marked ones, unmarked ones that count as
 * attended, and marks whose class is no longer in the timetable.
 */
export function listPastClasses(subjectId: string, sources: AttendanceSources): PastClass[] {
  const { entries, records } = sources;
  const scheduled = getRecentHistory(subjectId, sources, Infinity).map(({ date, entryId, status }) => ({
    date,
    status,
    entry: entries.find((entry) => entry.id === entryId),
    record: findClassRecord(subjectId, { dateStr: date, entryId }, sources),
  }));
  const shown = new Set(scheduled.map(({ record }) => record?.id));
  const others = records
    .filter((record) => record.subjectId === subjectId && !shown.has(record.id))
    .map((record) => ({ date: record.date, status: record.status, entry: entries.find((entry) => entry.id === record.timetableEntryId), record }));

  return [...scheduled, ...others]
    .map(({ record, ...item }) => ({
      ...item,
      entryId: item.entry?.id ?? record?.timetableEntryId,
      recordId: record?.id,
      key: record?.id ?? `${item.date}-${item.entry?.id}`,
      type: item.entry?.type ?? 'lecture',
    }))
    .sort(compareNewestFirst);
}

/** `present` includes the unmarked classes that count as attended; `assumed` is only those. */
export type HistoryFilter = 'all' | 'present' | 'absent' | 'assumed' | 'cancelled' | 'holiday';

export const matchesFilter = ({ status }: PastClass, filter: HistoryFilter): boolean =>
  filter === 'all' || status === filter || (filter === 'present' && status === 'assumed');

/** When a day has several classes, the status a student most needs to see wins. */
const DAY_PRIORITY: readonly HistoryStatus[] = ['absent', 'cancelled', 'holiday', 'present', 'assumed'];

function getDayMark(statuses: readonly HistoryStatus[], isExamDay: boolean): DayMark {
  const attended = statuses.some((status) => status === 'present' || status === 'assumed');
  if (attended && statuses.includes('absent')) return 'mixed';
  if (isExamDay && statuses.every((status) => status === 'cancelled')) return 'exam';
  return DAY_PRIORITY.find((status) => statuses.includes(status)) ?? 'assumed';
}

/** One mark per date for a calendar. */
export function getDayMarks(classes: readonly PastClass[], events: DayEvents): Map<string, DayMark> {
  const byDate = new Map<string, HistoryStatus[]>();
  for (const { date, status } of classes) byDate.set(date, [...(byDate.get(date) ?? []), status]);
  return new Map([...byDate].map(([date, statuses]) => [date, getDayMark(statuses, events[date] === 'exam')]));
}

/** Whether a mark belongs to a theory class or a lab, including marks saved before the class had its current id. */
function getRecordType(record: AttendanceRecord, sources: AttendanceSources): ClassType {
  const { entries } = sources;
  const linked = entries.find((entry) => entry.id === record.timetableEntryId);
  if (linked) return linked.type;
  const sameDay = getClassesOnDate(entries.filter((entry) => entry.subjectId === record.subjectId), record.date);
  return sameDay.find((entry) => findClassRecord(record.subjectId, { dateStr: record.date, entryId: entry.id }, sources)?.id === record.id)?.type ?? 'lecture';
}

/** Theory and lab attendance on their own, because colleges check them separately. Null unless a subject has both. */
export function splitTheoryAndLab(subject: Subject, target: number, sources: AttendanceSources): { theory: SubjectAttendance; lab: SubjectAttendance } | null {
  const entries = sources.entries.filter((entry) => entry.subjectId === subject.id);
  if (new Set(entries.map((entry) => entry.type)).size < 2) return null;

  const records = sources.records.filter((record) => record.subjectId === subject.id);
  const summarize = (type: ClassType) =>
    summarizeSubjectAttendance(subject, target, {
      ...sources,
      entries: entries.filter((entry) => entry.type === type),
      records: records.filter((record) => getRecordType(record, sources) === type),
    });
  return { theory: summarize('lecture'), lab: summarize('lab') };
}
