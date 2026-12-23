import { format, parseISO } from 'date-fns';
import { isRealDate } from '@/lib/routeParams';
import { isWithinHours, getDayOfWeek, timeToMinutes } from '@/lib/schedule';
import { DAY_NAMES, type AttendanceRecord, type ClassType, type DayEvents, type DayOfWeek, type ID, type SemesterBounds, type TimeSlot, type TimetableEntry } from '@/types';
import type { CountsFrom } from './classChange';
import { findConflict, type ClassTiming } from './classConflicts';
import { formatTimeRange } from '@/lib/classTime';

export type Repeat = 'weekly' | 'once';

/** What the class form holds. Empty text means "not filled in yet". */
export interface ClassDraft {
  repeat: Repeat;
  subjectId: ID;
  /** For weekly classes. */
  day: DayOfWeek | undefined;
  /** For extra classes. */
  date: string;
  /** For weekly classes in a semester that has begun. */
  countsFrom: CountsFrom;
  startTime: string;
  endTime: string;
  type: ClassType;
  room: string;
  /** Belongs to the subject, so it is saved there. */
  faculty: string;
  /** Empty uses the subject's colour, and follows it when it changes. */
  color: string;
}

export type ClassErrors = Partial<Record<'subjectId' | 'day' | 'date' | 'startTime' | 'endTime' | 'overlap', string>>;

interface ClassFormContext {
  /** This semester's classes. */
  entries: readonly TimetableEntry[];
  records: readonly AttendanceRecord[];
  events: DayEvents;
  semester: SemesterBounds | null;
  collegeHours: TimeSlot;
  today: string;
  /** The class being edited. */
  editing?: TimetableEntry;
  getSubjectName: (id: ID) => string;
}

const formatDay = (date: string) => format(parseISO(date), 'EEE d MMM');
const isBefore = (a: string, b: string) => timeToMinutes(a) < timeToMinutes(b);
const isSameTime = (a: string, b: string) => timeToMinutes(a) === timeToMinutes(b);

function getDateError(date: string, { semester, events }: ClassFormContext): string | undefined {
  if (!isRealDate(date)) return 'Choose the date of the class.';
  const { semesterStartDate: first, semesterEndDate: last } = semester ?? {};
  if (first && date < first) return `Your semester starts on ${formatDay(first)}.`;
  if (last && date > last) return `Your semester ends on ${formatDay(last)}.`;
  if (events[date]) return `${formatDay(date)} is marked as ${events[date] === 'holiday' ? 'a holiday' : 'an exam day'}. Clear it in Timetable, under Month, to add classes.`;
  return undefined;
}

function getTimeErrors({ startTime, endTime }: ClassDraft, collegeHours: TimeSlot): ClassErrors {
  const errors: ClassErrors = {};
  if (!startTime) errors.startTime = 'Choose when it starts.';
  if (!endTime) errors.endTime = 'Choose when it ends.';
  if (!startTime || !endTime) return errors;

  const outside = `Your college day is ${formatTimeRange(collegeHours)}.`;
  if (!isWithinHours({ startTime, endTime: startTime }, collegeHours)) errors.startTime = outside;

  // Only a college day that runs past midnight can hold a class that ends "before" it starts.
  const canCrossMidnight = isBefore(collegeHours.endTime, collegeHours.startTime);
  if (startTime === endTime || (isBefore(endTime, startTime) && !canCrossMidnight)) errors.endTime = 'It has to end after it starts.';
  else if (!errors.startTime && !isWithinHours({ startTime, endTime }, collegeHours)) errors.endTime = outside;
  return errors;
}

const toTiming = ({ repeat, day, date, startTime, endTime }: ClassDraft): ClassTiming | null => {
  if (repeat === 'once') return { date, startTime, endTime };
  return day === undefined ? null : { dayOfWeek: day, startTime, endTime };
};

function describeConflict(entry: TimetableEntry, repeat: Repeat, getSubjectName: (id: ID) => string): string {
  const name = getSubjectName(entry.subjectId);
  const time = formatTimeRange(entry);
  if (entry.date) return `Overlaps with an extra ${name} class on ${formatDay(entry.date)}, ${time}.`;
  const overlap = `Overlaps with ${name}, ${time}.`;
  return repeat === 'once' ? `${overlap} Pick another time, or cancel that class for the day.` : overlap;
}

/** An imported timetable may break a rule already. Changing only the room must still be possible. */
function keepsItsTime(draft: ClassDraft, editing: TimetableEntry | undefined): boolean {
  if (!editing || !draft.startTime || !draft.endTime) return false;
  if (!isSameTime(editing.startTime, draft.startTime) || !isSameTime(editing.endTime, draft.endTime)) return false;
  return draft.repeat === 'once' ? editing.date === draft.date : editing.dayOfWeek === draft.day;
}

/** The weekly class that stands in the way of an extra class, which can be called off on that day. */
export function findWeeklyClash(draft: ClassDraft, context: ClassFormContext): TimetableEntry | undefined {
  const timing = toTiming(draft);
  if (draft.repeat !== 'once' || !timing || !draft.startTime || !draft.endTime) return undefined;
  const clash = findConflict(timing, { ...context, editingId: context.editing?.id });
  return clash?.date ? undefined : clash;
}

/** What is wrong with the form, by field. Empty when it can be saved. */
export function validateClass(draft: ClassDraft, context: ClassFormContext): ClassErrors {
  const errors: ClassErrors = {};
  if (!draft.subjectId) errors.subjectId = 'Choose a subject.';
  if (keepsItsTime(draft, context.editing)) return errors;

  const dateError = draft.repeat === 'once' ? getDateError(draft.date, context) : undefined;
  if (dateError) errors.date = dateError;
  if (draft.repeat === 'weekly' && draft.day === undefined) errors.day = 'Choose a day.';
  Object.assign(errors, getTimeErrors(draft, context.collegeHours));

  const timing = toTiming(draft);
  if (!timing || errors.date || errors.startTime || errors.endTime) return errors;
  const conflict = findConflict(timing, { ...context, editingId: context.editing?.id });
  if (conflict) errors.overlap = describeConflict(conflict, draft.repeat, context.getSubjectName);
  return errors;
}

export const isOutsideCollegeHours = ({ startTime, endTime }: ClassDraft, collegeHours: TimeSlot): boolean =>
  Boolean(startTime && endTime) && !isWithinHours({ startTime, endTime }, collegeHours);

/** The saved form of a valid draft. A class keeps its own colour only when it differs from the subject's. */
export function toEntryData(draft: ClassDraft, subjectColor: string): Omit<TimetableEntry, 'id'> {
  const timing = toTiming(draft);
  if (!timing) throw new Error('A weekly class needs a day. Validate the draft before saving it.');
  return {
    subjectId: draft.subjectId,
    dayOfWeek: timing.date === undefined ? timing.dayOfWeek : getDayOfWeek(timing.date),
    date: timing.date,
    startTime: draft.startTime,
    endTime: draft.endTime,
    room: draft.room.trim(),
    type: draft.type,
    color: draft.color && draft.color !== subjectColor ? draft.color : undefined,
  };
}

type Details = Pick<ClassDraft, 'room' | 'type'>;

function getLatestDetails(subjectId: ID, entries: readonly TimetableEntry[]): Details {
  const latest = entries.filter((entry) => entry.subjectId === subjectId).at(-1);
  return { room: latest?.room ?? '', type: latest?.type ?? 'lecture' };
}

/** Room and type from the subject's latest class, so they are not asked for again. Keeps what the student entered. */
export function suggestDetails(draft: ClassDraft, subjectId: ID, entries: readonly TimetableEntry[]): Details {
  const before = getLatestDetails(draft.subjectId, entries);
  const next = getLatestDetails(subjectId, entries);
  const type = draft.type === before.type ? next.type : draft.type;
  // A lecture hall is no help for a lab, and the other way round.
  const suggestedRoom = type === next.type ? next.room : '';
  return { type, room: draft.room === before.room ? suggestedRoom : draft.room };
}

/** The confirmation after adding a class. */
export const describeAdded = ({ date, dayOfWeek }: Pick<TimetableEntry, 'date' | 'dayOfWeek'>): string =>
  date ? `Extra class added on ${formatDay(date)}` : `Class added to every ${DAY_NAMES[dayOfWeek]}`;
