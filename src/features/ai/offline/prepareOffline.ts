import { formatDateShort } from '@/lib/dateUtils';
import { countOf } from '@/lib/subjectData';
import { getMarkLabel } from '@/lib/attendanceWords';
import type { AttendanceStatus } from '@/types';
import type { AcademicActionDraft } from '../services/actionDraft';
import { describeEmptyDay } from './classAnswers';
import { readCollege, type College } from './college';
import { findCourses } from './findCourses';
import { findDate } from './findDate';
import { correctSpelling } from './spelling';

const EMPTY: Omit<AcademicActionDraft, 'message'> = { semester: null, subjects: [], classes: [], results: [], changes: [], attendanceRanges: [], attendance: [], reportedSgpa: null, reportedCredits: null };
const say = (message: string, rows: Partial<AcademicActionDraft> = {}): AcademicActionDraft => ({ ...EMPTY, ...rows, message });

const CLEARS = /\b(remove|delete|clear|undo|unmark|not a holiday|no longer)\b/;
const HOLIDAY = /\b(holiday|day off|college is (off|closed)|no college)\b/;
const STATUSES: readonly (readonly [AttendanceStatus, RegExp])[] = [
  ['cancelled', /\b(cancel|cancelled|canceled|called off|did ?n[o']?t (happen|take place)|was off)\b/],
  ['absent', /\b(absent|miss|missed|missing|skip|skipped|skipping|bunk|bunked|bunking|did ?n[o']?t (go|attend))\b/],
  ['present', /\b(present|attend|attended|went|going)\b/],
];
/** What is still to come. Without it, "Friday" is the last one. */
const LOOKS_AHEAD = /\b(will|i'll|going to|next|coming|tomorrow|cancel)\b/;

const HELP = 'Without AI I can mark attendance and holidays. Try "I missed CN today", "Mark all classes on Monday as attended" or "Friday is a holiday".';

function prepareHoliday(text: string, college: College): AcademicActionDraft {
  const { now } = college;
  const { date } = findDate(text, now);
  if (!date) return say('Which day is the holiday? Write it like "Friday is a holiday" or "25 Dec is a holiday".');
  const isHoliday = college.events[date] !== undefined;
  const day = formatDateShort(date);
  if (CLEARS.test(text)) {
    return isHoliday ? say(`${day} becomes a normal day again.`, { changes: [{ target: 'calendar', id: date, operation: 'delete', field: 'type', value: '' }] }) : say(`${day} is not saved as a holiday, so there is nothing to change.`);
  }
  return isHoliday ? say(`${day} is already a holiday.`) : say(`${day} becomes a holiday. Its classes won't count.`, { changes: [{ target: 'calendar', id: date, operation: 'update', field: 'type', value: 'holiday' }] });
}

function prepareMarks(question: string, text: string, status: AttendanceStatus | 'unmarked', college: College): AcademicActionDraft {
  const { now } = college;
  const date = findDate(text, now, !LOOKS_AHEAD.test(text)).date ?? college.today;
  const day = formatDateShort(date);
  const courses = findCourses(question, college.courses);
  const all = college.getClasses(date);
  if (all.length === 0) return say(describeEmptyDay(date, college));
  const classes = all.filter(({ course }) => courses.length === 0 || courses.includes(course));
  if (classes.length === 0) return say(`${courses.map(({ subject }) => subject.name).join(' and ')} has no class on ${day}.`);
  if (status === 'present' && date > college.today) return say(`${day} is still to come. You can mark a class as attended once it has taken place.`);

  if (status === 'unmarked') {
    return say(`${countOf(classes.length, 'class', 'classes')} on ${day} will be Not Marked again.`, {
      attendanceRanges: classes.map(({ entry, course }) => ({ subject: course.subject.name, from: date, to: date, start: entry.startTime, day: null, status })),
    });
  }
  return say(`${countOf(classes.length, 'class', 'classes')} on ${day} will be marked as ${getMarkLabel(status, date > college.today)}.`, {
    attendance: classes.map(({ entry, course }) => ({ subject: course.subject.name, date, start: entry.startTime, note: '', status })),
  });
}

/** Turns "I missed CN today" or "Friday is a holiday" into changes to check. Nothing is saved here. */
export function prepareOffline(question: string, now = new Date()): AcademicActionDraft {
  const college = readCollege(now);
  const ownWords = new Set(college.courses.flatMap(({ subject }) => subject.name.toLowerCase().match(/[a-z]+/g) ?? []));
  const text = correctSpelling(question.toLowerCase().replace(/[’‘]/g, "'"), ownWords);
  if (HOLIDAY.test(text)) return prepareHoliday(text, college);
  const status = STATUSES.find(([, words]) => words.test(text))?.[0];
  if (CLEARS.test(text) && /\b(mark|marks|attendance|absent|present|missed|attended)\b/.test(text)) return prepareMarks(question, text, 'unmarked', college);
  return status ? prepareMarks(question, text, status, college) : say(HELP);
}
