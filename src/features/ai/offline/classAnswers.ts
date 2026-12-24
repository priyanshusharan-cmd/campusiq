import { format, parseISO } from 'date-fns';
import { formatTimeRange, toMinuteRange, toTimeText, type MinuteRange } from '@/lib/classTime';
import { formatDateShort, formatTime } from '@/lib/dateUtils';
import { getDayOfWeek } from '@/lib/schedule';
import { countOf } from '@/lib/subjectData';
import { getMarkLabel } from '@/lib/attendanceWords';
import { formatMinutes } from '@/features/today/dayHeadline';
import { shiftDate, type College, type CollegeClass } from './college';
import type { PartOfDay } from './findDate';
import type { Asked } from './understand';

const PARTS: Record<PartOfDay, MinuteRange> = { morning: { start: 0, end: 12 * 60 }, afternoon: { start: 12 * 60, end: 17 * 60 }, evening: { start: 17 * 60, end: 24 * 60 } };
/** Shorter gaps are only the walk to the next room. */
const SHORTEST_BREAK = 20;
const DAYS_AHEAD = 28;

const minuteOf = (now: Date) => now.getHours() * 60 + now.getMinutes();
const at = (minute: number) => formatTime(toTimeText(minute));
type Wanted = Pick<Asked, 'courses' | 'type'>;
const matches = ({ courses, type }: Wanted, { course, entry }: CollegeClass) => (courses.length === 0 || courses.includes(course)) && (!type || entry.type === type);
/** " of Computer Networks", or nothing when it is about every subject. */
const aboutCourses = ({ courses }: Wanted) => (courses.length > 0 ? ` of ${courses.map(({ subject }) => subject.name).join(' and ')}` : '');
const countClasses = (count: number, { type }: Wanted) => (type === 'lab' ? countOf(count, 'lab') : countOf(count, 'class', 'classes'));
/** The class that takes place at a time of day. */
const findRunning = (classes: readonly CollegeClass[], minute: number, { hours }: College) =>
  classes.find(({ entry }) => {
    const { start, end } = toMinuteRange(entry, hours);
    return start <= minute && minute < end;
  });

/** "today", "tomorrow", or "on Friday 25 December". */
export function sayDay(date: string, today: string): string {
  if (date === today) return 'today';
  if (date === shiftDate(today, 1)) return 'tomorrow';
  if (date === shiftDate(today, -1)) return 'yesterday';
  return `on ${format(parseISO(date), 'EEEE d MMMM')}`;
}

/** "this afternoon", "tomorrow afternoon", or "on Friday 25 December in the afternoon". */
function sayPart(date: string, part: PartOfDay | undefined, today: string): string {
  const day = sayDay(date, today);
  if (!part) return day;
  if (date === today) return `this ${part}`;
  return day.startsWith('on ') ? `${day} in the ${part}` : `${day} ${part}`;
}

/** "9:00 – 10:00 AM: **Computer Networks**, Room 202" */
function describeClass({ entry, course }: CollegeClass): string {
  const details = [entry.type === 'lab' && !/lab/i.test(`${entry.room} ${course.subject.name}`) ? 'lab' : '', entry.room.trim()].filter(Boolean);
  return `${formatTimeRange(entry)}: **${course.subject.name}**${details.map((detail) => `, ${detail}`).join('')}`;
}

/** "**Computer Networks**, 9:00 – 10:00 AM, Room 202", to end a sentence with. */
const nameClass = ({ entry, course }: CollegeClass): string => [`**${course.subject.name}**`, formatTimeRange(entry), entry.room.trim()].filter(Boolean).join(', ');

/** Why a day has no classes. */
export function describeEmptyDay(date: string, { events, semester, today }: College): string {
  const day = sayDay(date, today);
  if (events[date]) return `${formatDateShort(date)} is a holiday, so there are no classes.`;
  if (semester.semesterStartDate && date < semester.semesterStartDate) return `Your semester starts on ${formatDateShort(semester.semesterStartDate)}, so there are no classes ${day}.`;
  if (semester.semesterEndDate && date > semester.semesterEndDate) return `Your semester ends on ${formatDateShort(semester.semesterEndDate)}, so there are no classes ${day}.`;
  return `You have no classes ${day}.`;
}

function answerWeek(asked: Asked, college: College): string {
  const { week } = asked;
  const monday = shiftDate(college.today, -getDayOfWeek(college.today) + (week === 'next' ? 7 : 0));
  const days = Array.from({ length: 7 }, (_, index) => shiftDate(monday, index)).map((date) => ({ date, classes: college.getClasses(date).filter((item) => matches(asked, item)) }));
  const total = days.reduce((sum, { classes }) => sum + classes.length, 0);
  const about = aboutCourses(asked);
  if (total === 0) return `You have no classes${about} ${week === 'next' ? 'next' : 'this'} week.`;
  const lines = days.flatMap(({ date, classes }) => {
    if (college.events[date]) return [`- **${formatDateShort(date)}:** Holiday`];
    if (classes.length === 0) return [];
    const names = classes.map(({ entry, course }) => `${course.label} ${formatTime(entry.startTime)}`).join(', ');
    return [`- **${formatDateShort(date)}:** ${names}`];
  });
  return `You have ${countClasses(total, asked)}${about} ${week === 'next' ? 'next' : 'this'} week:\n\n${lines.join('\n')}`;
}

export function answerSchedule(asked: Asked, college: College): string {
  if (asked.week && !asked.date) return answerWeek(asked, college);
  const { part, minute, edge } = asked;
  const date = asked.date ?? college.today;
  const when = sayPart(date, part, college.today);
  const all = college.getClasses(date);
  if (all.length === 0) return describeEmptyDay(date, college);

  if (minute !== undefined) {
    const running = findRunning(all, minute, college);
    return running ? `You have ${nameClass(running)}.` : `You have no class ${sayDay(date, college.today)} at ${at(minute)}.`;
  }
  const range = part && PARTS[part];
  const classes = all.filter((item) => matches(asked, item) && (!range || (toMinuteRange(item.entry, college.hours).start >= range.start && toMinuteRange(item.entry, college.hours).start < range.end)));
  if (classes.length === 0) return `You have no classes${aboutCourses(asked)} ${when}.`;
  if (edge) {
    const item = classes[edge === 'first' ? 0 : classes.length - 1];
    return `Your ${edge} class ${when} is ${nameClass(item)}.`;
  }

  const left = classes.filter(({ entry }) => toMinuteRange(entry, college.hours).start > minuteOf(college.now)).length;
  const progress = date !== college.today || left === classes.length ? '' : left === 0 ? '\n\nAll of them have started or are over.' : `\n\n${left} of them ${left === 1 ? 'is' : 'are'} still to come.`;
  return `You have ${countClasses(classes.length, asked)}${aboutCourses(asked)} ${when}:\n\n${classes.map((item) => `- ${describeClass(item)}`).join('\n')}${progress}`;
}

interface Upcoming {
  date: string;
  item: CollegeClass;
}

/** The next class that has not started yet. */
export function findNextClass(wanted: Wanted, college: College): Upcoming | undefined {
  for (let days = 0; days <= DAYS_AHEAD; days++) {
    const date = shiftDate(college.today, days);
    const item = college.getClasses(date).find((option) => matches(wanted, option) && (days > 0 || toMinuteRange(option.entry, college.hours).start > minuteOf(college.now)));
    if (item) return { date, item };
  }
  return undefined;
}

export function answerNextClass(asked: Asked, college: College): string {
  const minute = minuteOf(college.now);
  const current = findRunning(college.getClasses(college.today).filter((item) => matches(asked, item)), minute, college);
  const now = current ? `**${current.course.subject.name}** is on until ${formatTime(current.entry.endTime)}${current.entry.room ? `, ${current.entry.room}` : ''}. ` : '';
  const next = findNextClass(asked, college);
  if (!next) return `${now}${current ? 'After that, nothing' : 'Nothing'}${aboutCourses(asked)} is planned in the next ${DAYS_AHEAD / 7} weeks.`;
  const { date, item: { entry, course } } = next;
  const wait = date === college.today ? `, in ${formatMinutes(toMinuteRange(entry, college.hours).start - minute)}` : '';
  return `${now}${current ? 'Then' : 'Next is'} **${course.subject.name}**${asked.type === 'lab' ? ' lab' : ''} ${sayDay(date, college.today)} at ${formatTime(entry.startTime)}${wait}${entry.room ? `, ${entry.room}` : ''}.`;
}

/** The last class that is over, and what was marked for it. */
export function answerLastClass(asked: Asked, college: College): string {
  for (let days = 0; days <= DAYS_AHEAD; days++) {
    const date = shiftDate(college.today, -days);
    const item = college.getClasses(date).findLast((option) => matches(asked, option) && (days > 0 || toMinuteRange(option.entry, college.hours).end <= minuteOf(college.now)));
    if (!item) continue;
    const status = college.getStatus(date, item.entry);
    return `The last one was **${item.course.subject.name}** ${sayDay(date, college.today)}, ${formatTimeRange(item.entry)}: ${status ? getMarkLabel(status, false) : 'Not Marked'}.`;
  }
  return `No class${aboutCourses(asked)} took place in the last ${DAYS_AHEAD / 7} weeks.`;
}

export function answerRoom(asked: Asked, college: College): string {
  if (asked.courses.length === 0) return answerNextClass(asked, college);
  return asked.courses
    .map((course) => {
      const next = findNextClass({ courses: [course], type: asked.type }, college);
      const name = `**${course.subject.name}**`;
      if (!next) return `${name} has no class planned.`;
      const { room } = next.item.entry;
      return room ? `${name} is in ${room}, next ${sayDay(next.date, college.today)} at ${formatTime(next.item.entry.startTime)}.` : `No room is saved for ${name}. Open the class in Timetable to add it.`;
    })
    .join('\n');
}

/** The time between classes, inside college hours. */
function findGaps(classes: readonly CollegeClass[], college: College, limits: MinuteRange): MinuteRange[] {
  const open = toMinuteRange(college.hours, college.hours);
  const end = Math.min(open.end, limits.end);
  let from = Math.max(open.start, limits.start);
  const gaps: MinuteRange[] = [];
  for (const { start, end: over } of classes.map(({ entry }) => toMinuteRange(entry, college.hours)).sort((a, b) => a.start - b.start)) {
    if (Math.min(start, end) - from >= SHORTEST_BREAK) gaps.push({ start: from, end: Math.min(start, end) });
    from = Math.max(from, over);
  }
  if (end - from >= SHORTEST_BREAK) gaps.push({ start: from, end });
  return gaps;
}

export function answerFree({ date = '', part, minute }: Asked, college: College): string {
  const on = date || college.today;
  const day = sayDay(on, college.today);
  const classes = college.getClasses(on);
  if (classes.length === 0) return `Yes, you're free all day. ${describeEmptyDay(on, college)}`;
  if (minute !== undefined) {
    const busy = findRunning(classes, minute, college);
    return busy ? `No, you have ${nameClass(busy)}.` : `Yes, you have no class ${day} at ${at(minute)}.`;
  }
  const limits = part ? PARTS[part] : { start: 0, end: 48 * 60 };
  const gaps = findGaps(classes, college, limits);
  const when = sayPart(on, part, college.today);
  if (gaps.length === 0) return `No, you have classes ${when} without a break.`;
  const isWhole = part && gaps.length === 1 && !classes.some(({ entry }) => {
    const { start, end } = toMinuteRange(entry, college.hours);
    return start < limits.end && end > limits.start;
  });
  if (isWhole) return `Yes, you have no classes ${when}.`;
  return `You're free ${when}:\n\n${gaps.map(({ start, end }) => `- ${formatTimeRange({ startTime: toTimeText(start), endTime: toTimeText(end) })}, ${formatMinutes(end - start)}`).join('\n')}`;
}

export function answerHolidays({ date }: Asked, college: College): string {
  if (date) return college.events[date] ? `Yes, ${formatDateShort(date)} is a holiday.` : `No holiday is saved for ${formatDateShort(date)}.`;
  const coming = Object.keys(college.events).filter((day) => day >= college.today).sort();
  if (coming.length === 0) return 'No holidays are saved from today on. To add one, tap its date in the month view of Timetable.';
  return `Your next ${coming.length === 1 ? 'holiday is' : 'holidays are'}:\n\n${coming.slice(0, 10).map((day) => `- ${formatDateShort(day)}`).join('\n')}`;
}
