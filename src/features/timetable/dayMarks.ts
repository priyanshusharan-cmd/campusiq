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
  /** Scheduled classes, including those a holiday or exam day replaces. */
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
  if (event) return `${event === 'holiday' ? 'Holiday' : 'Exam day'}. ${classes > 0 ? `The ${plural(classes)} on this day ${classes === 1 ? "doesn't" : "don't"} count.` : ''}`.trim();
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

export type DayChange = 'attended' | 'missed' | 'holiday' | 'exam' | 'clear';

/** What a student can do with a whole day. A day still to come cannot have been attended. */
export function getDayChanges({ event, classes, records }: DaySummary, date: string, now: Date): DayChange[] {
  const isFuture = date > toDateString(now);
  const changes: DayChange[] = [];
  if (classes > 0 && !isFuture) changes.push('attended');
  if (classes > 0) changes.push('missed');
  if (event !== 'holiday') changes.push('holiday');
  if (event !== 'exam') changes.push('exam');
  if (event || records.length > 0) changes.push('clear');
  return changes;
}

/** Names what a change overwrites or removes, or null when nothing is lost. */
export function describeLoss({ event, records }: DaySummary, change: DayChange): string | null {
  const marks = records.length === 1 ? 'the mark' : `the ${records.length} marks`;
  // A holiday or exam day made these marks itself, so replacing them loses nothing the student entered.
  if (change !== 'clear') return records.length > 0 && !event ? `This replaces ${marks} you already have on this day.` : null;
  const label = event === 'holiday' ? 'the holiday' : event === 'exam' ? 'the exam day' : null;
  return `This removes ${[records.length > 0 ? marks : null, label].filter(Boolean).join(' and ')}. Classes you don't mark count as attended.`;
}
