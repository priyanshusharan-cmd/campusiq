import { differenceInCalendarDays, parseISO } from 'date-fns';
import { formatDateShort } from '@/lib/dateUtils';
import { describeOutlook } from '@/lib/forecast';
import { formatPercent } from '@/lib/percent';
import { countOf } from '@/lib/subjectData';
import { answerNextClass } from './classAnswers';
import type { College, CollegeSubject } from './college';
import { answerGrades } from './gradeAnswers';
import type { Asked } from './understand';

const chosen = ({ courses }: Asked, college: College) => (courses.length > 0 ? courses : college.courses);
const nameOf = ({ subject }: CollegeSubject) => `**${subject.name}**`;

export function answerTeacher(asked: Asked, college: College): string {
  const courses = chosen(asked, college);
  if (courses.length === 1) {
    const [course] = courses;
    return course.subject.faculty ? `${nameOf(course)} is taught by ${course.subject.faculty}.` : `No teacher is saved for ${nameOf(course)}. You can add one under Subjects.`;
  }
  return courses.map((course) => `- ${nameOf(course).replace(/\*\*$/, ':**')} ${course.subject.faculty || 'No Teacher Saved'}`).join('\n');
}

export function answerTarget(asked: Asked, college: College): string {
  const courses = chosen(asked, college);
  const targets = new Set(courses.map(({ attendance }) => attendance.target));
  if (targets.size === 1) return `Your attendance target${courses.length === 1 ? ` in ${nameOf(courses[0])}` : ''} is ${[...targets][0]}%.`;
  return `Your attendance targets:\n\n${courses.map((course) => `- ${nameOf(course).replace(/\*\*$/, ':**')} ${course.attendance.target}%`).join('\n')}`;
}

export function answerCredits(asked: Asked, college: College): string {
  if (asked.courses.length === 1) return `${nameOf(asked.courses[0])} has ${countOf(asked.courses[0].subject.credits, 'credit')}.`;
  const total = college.courses.reduce((sum, { subject }) => sum + subject.credits, 0);
  return `You have ${countOf(total, 'credit')} in semester ${college.semesterNumber}:\n\n${college.courses.map((course) => `- ${nameOf(course).replace(/\*\*$/, ':**')} ${course.subject.credits}`).join('\n')}`;
}

export function answerSubjects(_asked: Asked, { courses, semesterNumber }: College): string {
  return `You have ${countOf(courses.length, 'subject')} in semester ${semesterNumber}:\n\n${courses.map(({ subject }) => `- ${subject.name}${subject.code ? `, ${subject.code}` : ''}`).join('\n')}`;
}

export function answerSemester(_asked: Asked, { semester, semesterNumber, today }: College): string {
  const { semesterStartDate: start, semesterEndDate: end } = semester;
  if (!start || !end) return 'Your semester dates are not saved yet. Add them in your profile.';
  if (today < start) return `Semester ${semesterNumber} starts on ${formatDateShort(start)} and ends on ${formatDateShort(end)}.`;
  if (today > end) return `Semester ${semesterNumber} ended on ${formatDateShort(end)}.`;
  const days = differenceInCalendarDays(parseISO(end), parseISO(today));
  return `Semester ${semesterNumber} ends on ${formatDateShort(end)}, ${days === 0 ? 'which is today' : `in ${countOf(days, 'day')}`}.`;
}

/** For a question that only names a subject: how it stands, and when it is next. */
export function answerOverview(asked: Asked, college: College): string {
  return asked.courses
    .map((course) => {
      const { attendance, needs } = course;
      const only = { ...asked, courses: [course] };
      const standing = attendance.totalClasses > 0 ? `${nameOf(course)} is at ${formatPercent(attendance.percentage, attendance.target)}: ${describeOutlook(attendance)}.` : `${nameOf(course)} has no counted classes yet.`;
      return [standing, answerNextClass(only, college), needs.expected ? answerGrades(only, college) : ''].filter(Boolean).join(' ');
    })
    .join('\n\n');
}

/** Questions to ask next, about one of the student's own subjects. */
export function suggestQuestions({ courses }: College): string {
  const example = (courses.find(({ attendance }) => attendance.totalClasses > 0) ?? courses[0])?.label ?? 'Maths';
  return [`When is my next ${example} class?`, `If I miss 2 ${example} classes, what happens?`, 'Can I skip tomorrow?', `What do I need for an A in ${example}?`, 'Am I free on Friday afternoon?'].map((question) => `- ${question}`).join('\n');
}
