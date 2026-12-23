import type { DayMark } from '@/components/ui/attendanceStatus';
import { getClassesOnDate, getUnmarkedClasses, toDateString } from '@/lib';
import type { AttendanceRecord, AttendanceStatus, DayEvent, DayEvents, ID, SemesterBounds, TimetableEntry } from '@/types';

/** This semester's saved data. Older semesters share weekdays with it and must stay out. */
export interface DaySources {
  subjectIds: ReadonlySet<ID>;
  entries: TimetableEntry[];
  records: AttendanceRecord[];
  events: DayEvents;
  semester: SemesterBounds | null;
}

export interface DaySummary {
  event?: DayEvent;
  /** Scheduled classes, including those a holiday replaces. */
  classes: number;
  records: AttendanceRecord[];
}

export function summarizeDay(date: string, { subjectIds, entries, records, events, semester }: DaySources): DaySummary {
  return {
    event: events[date],
    classes: getClassesOnDate(entries, date, { semester }).filter((entry) => subjectIds.has(entry.subjectId)).length,
    records: records.filter((record) => record.date === date && subjectIds.has(record.subjectId)),
  };
}

const countStatus = (records: readonly AttendanceRecord[], status: AttendanceStatus) => records.filter((record) => record.status === status).length;

function markFromStatuses(statuses: ReadonlySet<AttendanceStatus | 'assumed'>): DayMark {
  const attended = statuses.has('present') || statuses.has('assumed');
  if (attended && statuses.has('absent')) return 'mixed';
  if (statuses.has('present')) return 'present';
  if (statuses.has('absent')) return 'absent';
  if (statuses.has('assumed')) return 'assumed';
  return statuses.has('cancelled') ? 'cancelled' : 'holiday';
}

/** The calendar status of every date that has one. */
export function getDayMarks({ subjectIds, entries, records, events, semester }: DaySources, now: Date): Record<string, DayMark> {
  const byDate = new Map<string, Set<AttendanceStatus | 'assumed'>>();
  const add = (date: string, status: AttendanceStatus | 'assumed') => byDate.set(date, (byDate.get(date) ?? new Set()).add(status));

  records.filter(({ subjectId }) => subjectIds.has(subjectId)).forEach(({ date, status }) => add(date, status));
  subjectIds.forEach((id) => getUnmarkedClasses(id, { entries, records, events, semester, now }).forEach(({ dateStr }) => add(dateStr, 'assumed')));

  const marks = Object.fromEntries([...byDate].map(([date, statuses]) => [date, markFromStatuses(statuses)]));
  return { ...marks, ...events };
}

const plural = (count: number) => (count === 1 ? '1 class' : `${count} classes`);

/** What is saved for a day, in one or two short sentences. */
export function describeDay({ event, classes, records }: DaySummary, isPast: boolean): string {
  if (event) return `Holiday. ${classes > 0 ? `The ${plural(classes)} on this day ${classes === 1 ? "doesn't" : "don't"} count.` : ''}`.trim();
  if (records.length === 0) {
    if (classes === 0) return 'No classes on this day.';
    return `${plural(classes)}${isPast ? ', not marked. They count as attended.' : '.'}`;
  }
  const attended = countStatus(records, 'present');
  const missed = countStatus(records, 'absent');
  const off = records.length - attended - missed;
  const unmarked = Math.max(0, classes - records.length);
  const parts = [attended ? `${attended} attended` : null, missed ? `${missed} missed` : null, off ? `${off} cancelled` : null, unmarked ? `${unmarked} not marked` : null];
  return `${parts.filter(Boolean).join(', ')}.`;
}

/** What a student can mark a whole day as, the same as one class. A day still to come cannot have been attended. */
export function getDayChoices({ classes }: DaySummary, date: string, now: Date): AttendanceStatus[] {
  if (classes === 0) return ['holiday'];
  return date > toDateString(now) ? ['absent', 'cancelled', 'holiday'] : ['present', 'absent', 'cancelled', 'holiday'];
}

/** The one mark that every class of the day has, or undefined when they differ or some are not marked. */
export function getDayStatus({ event, classes, records }: DaySummary): AttendanceStatus | undefined {
  if (event) return event;
  const [first] = records;
  const isUniform = first !== undefined && records.length >= classes && records.every(({ status }) => status === first.status);
  return isUniform ? first.status : undefined;
}
