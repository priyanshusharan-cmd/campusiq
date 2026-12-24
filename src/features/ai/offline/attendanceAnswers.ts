import { answerSubject } from '@/features/attendance/subjectAnswer';
import { sortByUrgency } from '@/features/attendance/overview';
import { calcAttendancePercentage, calcCanMiss, calcNeedToAttend } from '@/lib/attendanceUtils';
import { formatDateShort, formatTime } from '@/lib/dateUtils';
import { getDayOfWeek } from '@/lib/schedule';
import { describeOutlook } from '@/lib/forecast';
import { formatPercent } from '@/lib/percent';
import { countOf, joinWithAnd } from '@/lib/subjectData';
import { getMarkLabel } from '@/lib/attendanceWords';
import type { SubjectAttendance } from '@/types';
import { describeEmptyDay, sayDay } from './classAnswers';
import { shiftDate, type College, type CollegeSubject } from './college';
import type { Asked } from './understand';

const NOT_MARKED = 'Not Marked classes are counted as Attended.';
const NOTHING_COUNTED = 'No classes have been counted yet. Once they are, I can tell you how many you can miss.';

const chosen = ({ courses }: Asked, college: College) => (courses.length > 0 ? courses : college.courses);
const nameOf = ({ subject }: CollegeSubject) => `**${subject.name}**`;
const percentOf = ({ percentage, target }: SubjectAttendance) => formatPercent(percentage, target);

/** The subject that needs attention first. */
function byUrgency(courses: readonly CollegeSubject[]): CollegeSubject[] {
  const order = sortByUrgency(courses.map(({ attendance }) => attendance)).map(({ subjectId }) => subjectId);
  return [...courses].sort((a, b) => order.indexOf(a.subject.id) - order.indexOf(b.subject.id));
}

export function answerAttendance(asked: Asked, college: College): string {
  const courses = byUrgency(chosen(asked, college));
  if (courses.length === 1) {
    const [{ attendance }] = courses;
    if (attendance.totalClasses === 0) return `No ${nameOf(courses[0])} classes have been counted yet.`;
    const { detail } = answerSubject(attendance, null);
    return `${nameOf(courses[0])} is at ${percentOf(attendance)}, ${attendance.present} of ${attendance.totalClasses} classes: ${describeOutlook(attendance)}.\n\n${detail}`;
  }
  const counted = courses.filter(({ attendance }) => attendance.totalClasses > 0);
  if (counted.length === 0) return NOTHING_COUNTED;
  const safe = counted.filter(({ attendance }) => attendance.canMiss > 0).length;
  const lines = courses.map((course) => `- ${nameOf(course).replace(/\*\*$/, ':**')} ${course.attendance.totalClasses > 0 ? `${percentOf(course.attendance)}, ` : ''}${describeOutlook(course.attendance)}`);
  return `${safe === 0 ? "You can't skip a class in any subject right now." : `You can skip a class in ${safe} of ${courses.length} subjects.`}\n\n${lines.join('\n')}\n\n${NOT_MARKED}`;
}

/** The subjects to worry about, or the safest one. */
export function answerRanking(asked: Asked, college: College): string {
  const counted = byUrgency(college.courses.filter(({ attendance }) => attendance.totalClasses > 0));
  if (counted.length === 0) return NOTHING_COUNTED;
  if (asked.best) {
    const top = [...counted].sort((a, b) => b.attendance.percentage - a.attendance.percentage || b.attendance.canMiss - a.attendance.canMiss)[0];
    return `Your best attendance is in ${nameOf(top)}, at ${percentOf(top.attendance)}: ${describeOutlook(top.attendance)}.`;
  }
  const limit = asked.percent;
  const below = counted.filter(({ attendance }) => attendance.percentage < (limit ?? attendance.target));
  if (below.length === 0) return `Nothing is below ${limit === undefined ? 'its target' : `${limit}%`}. The closest is ${nameOf(counted[0])}, at ${percentOf(counted[0].attendance)}: ${describeOutlook(counted[0].attendance)}.`;
  const lines = below.map((course) => `- ${nameOf(course).replace(/\*\*$/, ':**')} ${percentOf(course.attendance)}, ${describeOutlook(course.attendance)}`);
  return `${below.length === 1 ? 'One subject is' : `${below.length} subjects are`} below ${limit === undefined ? 'target' : `${limit}%`}:\n\n${lines.join('\n')}`;
}

/** "86% to 79%", and whether that still meets the target. */
function describeChange({ present, totalClasses, percentage, target }: SubjectAttendance, count: number, attends: boolean): { change: string; isSafe: boolean; next: string } {
  const newPresent = present + (attends ? count : 0);
  const newTotal = totalClasses + count;
  const after = calcAttendancePercentage(newPresent, newTotal);
  const canMiss = calcCanMiss(newPresent, newTotal, target);
  const need = calcNeedToAttend(newPresent, newTotal, target);
  const isSafe = after >= target;
  const start = totalClasses > 0 ? `${formatPercent(percentage, target)} to ` : '';
  const next = isSafe
    ? canMiss === 0 ? 'After that you could not miss another one.' : Number.isFinite(canMiss) ? `After that you could still miss ${canMiss}.` : ''
    : Number.isFinite(need) ? `You would then have to attend ${need === 1 ? 'the next one' : `the next ${need}`} to get back to ${target}%.` : `You could not get back to ${target}%.`;
  return { change: `${start}${formatPercent(after, target)}`, isSafe, next };
}

export function answerWhatIf(asked: Asked, college: College): string {
  const count = asked.count ?? 1;
  const courses = byUrgency(chosen(asked, college));
  const classes = countOf(count, 'class', 'classes');
  if (courses.length === 1) {
    const { change, isSafe, next } = describeChange(courses[0].attendance, count, asked.attends);
    const { target } = courses[0].attendance;
    return `If you ${asked.attends ? 'attend' : 'miss'} ${classes} of ${nameOf(courses[0])}, you go from ${change}, ${isSafe ? 'which meets' : 'below'} your ${target}% target. ${next}`.trim();
  }
  const lines = courses.map((course) => {
    const { change, isSafe } = describeChange(course.attendance, count, asked.attends);
    return `- ${nameOf(course).replace(/\*\*$/, ':**')} ${change}, ${isSafe ? 'Safe' : 'Below Target'}`;
  });
  return `If you ${asked.attends ? 'attend' : 'miss'} ${classes} in a subject, it goes from:\n\n${lines.join('\n')}`;
}

/** Classes of a subject from now to the end of the semester. */
function countLeft(course: CollegeSubject, college: College): number | undefined {
  const last = college.semester.semesterEndDate;
  if (!last) return undefined;
  let count = 0;
  for (let date = shiftDate(college.today, 1); date <= last; date = shiftDate(date, 1)) count += college.getClasses(date).filter((item) => item.course === course).length;
  return count;
}

export function answerPercentNeeds(asked: Asked, college: College): string {
  const target = Math.min(asked.percent ?? 75, 100);
  const lines = byUrgency(chosen(asked, college)).map((course) => {
    const { present, totalClasses, percentage } = course.attendance;
    const name = nameOf(course).replace(/\*\*$/, ':**');
    if (totalClasses === 0) return `- ${name} No Classes Yet`;
    if (percentage >= target) {
      const canMiss = calcCanMiss(present, totalClasses, target);
      return `- ${name} already at ${formatPercent(percentage, target)}, ${canMiss === 0 ? "Can't Miss the Next One" : `Can Miss ${canMiss}`}`;
    }
    const need = calcNeedToAttend(present, totalClasses, target);
    const left = countLeft(course, college);
    if (!Number.isFinite(need) || (left !== undefined && need > left)) return `- ${name} out of reach, now at ${formatPercent(percentage, target)}${left === undefined ? '' : ` with ${countOf(left, 'class', 'classes')} left`}`;
    return `- ${name} attend the next ${countOf(need, 'class', 'classes')}, now at ${formatPercent(percentage, target)}`;
  });
  return `For ${target}% attendance:\n\n${lines.join('\n')}`;
}

/** The days a question is about, and how to call them. */
function getDays({ date, week, days }: Asked, { today }: College): { dates: string[]; name: string } {
  if (week) {
    const monday = shiftDate(today, -getDayOfWeek(today) + (week === 'next' ? 7 : 0));
    return { dates: Array.from({ length: 7 }, (_, index) => shiftDate(monday, index)).filter((day) => day >= today), name: week === 'next' ? 'next week' : 'the rest of this week' };
  }
  const first = date ?? today;
  if (days) return { dates: Array.from({ length: days }, (_, index) => shiftDate(first, index)), name: `for ${days === 7 ? 'a week' : `${days} days`}` };
  return { dates: [first], name: sayDay(first, today) };
}

/** "Can I skip tomorrow?" Counts every class of those days which is not marked yet. */
export function answerSkipDay(asked: Asked, college: College): string {
  const { courses, type } = asked;
  const { dates, name: day } = getDays(asked, college);
  const [on] = dates;
  if (on < college.today) return `That day is over. To mark it as Missed, write "I missed my classes ${day}".`;
  const planned = dates.flatMap((date) => college.getClasses(date).map((item) => ({ ...item, date }))).filter(({ course, entry }) => (courses.length === 0 || courses.includes(course)) && (!type || entry.type === type));
  const classes = planned.filter(({ date, entry }) => college.getStatus(date, entry) === undefined);
  if (classes.length === 0) return dates.length === 1 && college.getClasses(on).length === 0 ? describeEmptyDay(on, college) : `There is nothing left to skip ${day}.`;

  const counts = new Map<CollegeSubject, number>();
  classes.forEach(({ course }) => counts.set(course, (counts.get(course) ?? 0) + 1));
  const results = byUrgency([...counts.keys()]).map((course) => ({ course, count: counts.get(course) ?? 0, ...describeChange(course.attendance, counts.get(course) ?? 0, false) }));
  const risky = results.filter(({ isSafe }) => !isSafe);
  const risks = joinWithAnd(risky.map(({ course }) => nameOf(course)));
  const answer =
    risky.length === 0 ? `Yes, you can skip ${classes.length === 1 ? nameOf(results[0].course) : `all ${classes.length} classes`} ${day}.`
    : risky.length === results.length ? `Better not. That would put ${results.length === 1 ? risks : 'every subject'} below your target.`
    : `Not all of them. ${dates.length === 1 ? `Go to ${risks} ${day}` : `Keep going to ${risks}`}. The rest is safe to skip.`;
  const lines = results.map(({ course, count, change, isSafe }) => `- ${nameOf(course).replace(/\*\*$/, ':**')} ${change}${count > 1 ? ` for ${count} classes` : ''}, ${isSafe ? 'Safe to Skip' : "Don't Skip"}`);
  return `${answer}\n\n${lines.join('\n')}`;
}

/** What was marked: on one day, or in total. */
export function answerRecord(asked: Asked, college: College): string {
  const { date } = asked;
  if (date) {
    const classes = college.getClasses(date).filter(({ course }) => asked.courses.length === 0 || asked.courses.includes(course));
    if (classes.length === 0) return describeEmptyDay(date, college);
    const lines = classes.map(({ entry, course }) => {
      const status = college.getStatus(date, entry);
      return `- ${formatTime(entry.startTime)} ${nameOf(course)}: ${status ? getMarkLabel(status, date > college.today) : 'Not Marked'}`;
    });
    return `Your classes ${sayDay(date, college.today)}:\n\n${lines.join('\n')}`;
  }
  const lines = byUrgency(chosen(asked, college)).map((course) => {
    const { present, absent, totalClasses } = course.attendance;
    const missed = college.records.filter(({ subjectId, status }) => subjectId === course.subject.id && status === 'absent').map((record) => record.date).sort();
    const last = missed.at(-1);
    return `- ${nameOf(course).replace(/\*\*$/, ':**')} ${present} of ${totalClasses} Attended, ${absent} Missed${last ? `, last on ${formatDateShort(last)}` : ''}`;
  });
  return lines.length > 0 ? `${lines.join('\n')}\n\n${NOT_MARKED}` : NOTHING_COUNTED;
}
