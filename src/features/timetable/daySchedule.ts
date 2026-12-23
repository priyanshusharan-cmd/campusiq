import { differenceInMinutes, parseISO } from 'date-fns';
import { statusLooks } from '@/components/ui/attendanceStatus';
import { formatShortTimeRange, getCollegeDate, toMinuteRange } from '@/lib/classTime';
import { findClassRecord, getClassesOnDate, timeToMinutes } from '@/lib';
import { describeOutlook, describeOutlookBriefly } from '@/lib/forecast';
import type { AttendanceRecord, AttendanceStatus, DayEvent, DayEvents, SemesterBounds, SubjectAttendance, TimeSlot, TimetableEntry, TimetableEntryWithSubject } from '@/types';

/** `now` is running, `past` is over. */
type ClassMoment = 'past' | 'now' | 'later';

/** One class on one date, with everything the timetable shows about it. */
export interface ScheduledClass {
  entry: TimetableEntryWithSubject;
  date: string;
  moment: ClassMoment;
  /** What the student marked. */
  status?: AttendanceStatus;
  attendance?: SubjectAttendance;
}

export interface DaySchedule {
  date: string;
  isToday: boolean;
  isInSemester: boolean;
  /** Set when a holiday replaces the classes. */
  event?: DayEvent;
  classes: ScheduledClass[];
}

interface ScheduleSources {
  entries: TimetableEntry[];
  records: AttendanceRecord[];
  events: DayEvents;
  semester: SemesterBounds | null;
  attendance: readonly SubjectAttendance[];
  collegeHours: TimeSlot;
  /** Adds subject details and leaves out classes of other semesters. */
  addSubjects: (entries: TimetableEntry[]) => TimetableEntryWithSubject[];
  now: Date;
}

function getMoment(entry: TimetableEntry, date: string, collegeHours: TimeSlot, now: Date): ClassMoment {
  const minute = differenceInMinutes(now, parseISO(date));
  const { start, end } = toMinuteRange(entry, collegeHours);
  if (end <= minute) return 'past';
  return start <= minute ? 'now' : 'later';
}

export const isInSemester = (date: string, { semesterStartDate, semesterEndDate }: SemesterBounds): boolean =>
  (!semesterStartDate || date >= semesterStartDate) && (!semesterEndDate || date <= semesterEndDate);

/** Everything about one date in the timetable. */
export function getDaySchedule(date: string, { entries, records, events, semester, attendance, collegeHours, addSubjects, now }: ScheduleSources): DaySchedule {
  const onDate = records.filter((record) => record.date === date);
  const classes = addSubjects(getClassesOnDate(entries, date, { semester, events })).map((entry) => ({
    entry,
    date,
    moment: getMoment(entry, date, collegeHours, now),
    status: findClassRecord(entry.subjectId, { dateStr: date, entryId: entry.id }, { entries, records: onDate })?.status,
    attendance: attendance.find(({ subjectId }) => subjectId === entry.subjectId),
  }));
  return { date, isToday: date === getCollegeDate(now, collegeHours), isInSemester: isInSemester(date, semester ?? {}), event: events[date], classes };
}

/** What matters about a class right now, in a few words. */
export function describeClassState({ status, moment, attendance }: ScheduledClass, isToday: boolean): string {
  if (status) return statusLooks[status].label;
  if (moment === 'now') return 'Happening now';
  if (moment === 'past') return isToday ? 'Not marked yet' : 'Counted as attended';
  return attendance ? describeOutlook(attendance) : '';
}

/** The same in two or three words, to follow the room. */
function describeBriefly({ status, moment, attendance }: ScheduledClass, isToday: boolean): string {
  if (status) return statusLooks[status].label.toLowerCase();
  // Today's class has a "Mark" beside it, which says that it is not marked.
  if (moment === 'past') return isToday ? '' : 'counted as attended';
  return attendance ? describeOutlookBriefly(attendance) : '';
}

const isOnTheHour = ({ startTime, endTime }: TimetableEntry): boolean => [startTime, endTime].every((time) => timeToMinutes(time) % 60 === 0);

/** The one line under a class: "Room 202, can miss 3". Says the time too when the hours beside it are not exact. */
export function describeClassNote(item: ScheduledClass, isToday: boolean): string {
  const { entry } = item;
  const time = isOnTheHour(entry) ? '' : formatShortTimeRange(entry);
  const type = entry.type === 'lab' && !/lab/i.test(entry.room) ? 'lab' : '';
  const note = [time, entry.room.trim(), type, describeBriefly(item, isToday)].filter(Boolean).join(', ');
  return note.charAt(0).toUpperCase() + note.slice(1);
}
