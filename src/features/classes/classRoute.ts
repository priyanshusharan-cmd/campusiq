import { isRealDate, readParam, type RouteParams } from '@/lib/routeParams';
import { timeToMinutes } from '@/lib/schedule';
import { DAY_NAMES, type DayOfWeek, type ID, type Subject, type TimetableEntry } from '@/types';
import { suggestDetails, type ClassDraft } from './classForm';
import { toTimeText } from '@/lib/classTime';

/** The three addresses that open the class form. They differ only in what is filled in. */
export type ClassRoute = 'class' | 'extra-class' | 'lab';

const DAYS: readonly DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];
const TIME = /^(\d{1,2}):(\d{2})\s*([AP]M)?$/i;

const readDay = (text: string | undefined): DayOfWeek | undefined => DAYS.find((day) => DAY_NAMES[day].toLowerCase() === text?.toLowerCase());

/** Accepts "14:00" and "02:00 PM". Anything else leaves the field empty. */
function readTime(text: string | undefined): string {
  const match = text?.match(TIME);
  if (!match) return '';
  const [time, hours, minutes, period] = match;
  const isClockTime = Number(hours) <= (period ? 12 : 23) && Number(minutes) <= 59;
  return isClockTime ? toTimeText(timeToMinutes(time)) : '';
}

/** The id of the class to edit, if the address asks for one. */
export const readEditId = (params: RouteParams): ID | undefined => readParam(params, 'editId');

/** Whether the subject list should only offer subjects with a lab. */
export const wantsLabSubjects = (params: RouteParams): boolean => readParam(params, 'isLabOnly') === 'true';

interface SavedClasses {
  subjects: readonly Subject[];
  entries: readonly TimetableEntry[];
  today: string;
  /** Whether the student has marked attendance this semester. */
  hasMarks: boolean;
}

/** A new class with everything the address and the saved classes already say. An extra class starts on today's date. */
export function readNewClass(params: RouteParams, route: ClassRoute, { subjects, entries, today, hasMarks }: SavedClasses): ClassDraft {
  const asked = readParam(params, 'subjectId');
  const subject = subjects.length === 1 ? subjects[0] : subjects.find(({ id }) => id === asked);
  const date = readParam(params, 'date');
  const blank: ClassDraft = {
    repeat: route === 'extra-class' ? 'once' : 'weekly',
    subjectId: '',
    day: readDay(readParam(params, 'initialDay')),
    date: isRealDate(date) ? date : today,
    countsFrom: hasMarks ? 'today' : 'semesterStart',
    startTime: readTime(readParam(params, 'initialStartTime')),
    endTime: readTime(readParam(params, 'initialEndTime')),
    type: route === 'lab' || readParam(params, 'isLab') === 'true' ? 'lab' : 'lecture',
    room: '',
    faculty: '',
    color: '',
  };
  return subject ? { ...blank, ...suggestDetails(blank, subject.id, entries), subjectId: subject.id, faculty: subject.faculty } : blank;
}

/** The form for a saved class. */
export function toClassDraft(entry: TimetableEntry, subject: Subject | undefined): ClassDraft {
  return {
    repeat: entry.date ? 'once' : 'weekly',
    subjectId: entry.subjectId,
    day: entry.dayOfWeek,
    date: entry.date ?? '',
    countsFrom: 'today',
    startTime: toTimeText(timeToMinutes(entry.startTime)),
    endTime: toTimeText(timeToMinutes(entry.endTime)),
    type: entry.type,
    room: entry.room,
    faculty: subject?.faculty ?? '',
    color: entry.color ?? '',
  };
}
