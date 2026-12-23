import { formatShortTime } from '@/lib/dateUtils';
import { DAY_NAMES, DAY_SHORT_NAMES, getExamTypeLabel } from '@/types';
import type { AcademicActionDraft, ActionChange, ActionClass, ActionSnapshot, AttendanceRange } from '../services/actionDraft';
import { describeFieldChange, isTime, showDate, showTime, showValue } from './changeText';
import type { RowProblem } from './reviewProblems';
import { SECTION_FIELDS, type SectionKey } from './reviewFields';

interface RowText {
  title: string;
  note: string;
}

const join = (parts: readonly (string | null | false | undefined)[]) => parts.filter(Boolean).join(', ');

/** "9:00 to 10:00 AM". The first period is left out when both are the same, because AM and PM are easy to misread in a photo. */
export function showTimes(start: string, end: string): string {
  if (!isTime(start) && !isTime(end)) return 'no times yet';
  const [from, until] = [showTime(start), showTime(end)];
  const samePeriod = from.slice(-2) === until.slice(-2);
  return `${samePeriod && isTime(start) ? formatShortTime(start) : from} to ${until}`;
}

const getFieldText = (section: Exclude<SectionKey, 'changes'>, key: string, value: string) => {
  const field = SECTION_FIELDS[section].find((item) => item.key === key);
  return field ? showValue(field, value) : value;
};

const describeClass = ({ subject, start, end, room, type }: ActionClass): RowText => ({
  title: subject || 'Class without a subject',
  note: join([showTimes(start, end), type === 'lab' && 'lab', room]),
});

const describeRange = ({ subject, status, from, to, day, start }: AttendanceRange): RowText => ({
  title: subject || 'All subjects',
  note: join([
    getFieldText('attendanceRanges', 'status', status),
    from === to ? showDate(from) : `${showDate(from)} to ${showDate(to)}`,
    day !== null && `only ${DAY_NAMES[day]}s`,
    start && `only the ${showTime(start)} class`,
  ]),
});

/** The saved item a change is about, and its current value. */
function findChanged({ target, id, field }: ActionChange, saved: ActionSnapshot): { name: string; current: string } {
  const subjectName = (subjectId: string) => saved.subjects.find((subject) => subject.id === subjectId)?.name;
  const read = (item: object | null | undefined) => String((item && Reflect.get(item, field)) ?? '');
  switch (target) {
    case 'class': {
      const entry = saved.entries.find((item) => item.id === id);
      const when = entry && `${entry.date ? showDate(entry.date) : DAY_NAMES[entry.dayOfWeek]} ${showTime(entry.startTime)}`;
      return { name: join([entry && subjectName(entry.subjectId), when]) || 'A class', current: read(entry) };
    }
    case 'assignment': {
      const assignment = saved.assignments.find((item) => item.id === id);
      return { name: assignment?.title ?? 'An assignment', current: read(assignment) };
    }
    case 'exam': {
      const exam = saved.exams.find((item) => item.id === id);
      return { name: join([exam && `${subjectName(exam.subjectId) ?? ''} ${getExamTypeLabel(exam.type).toLowerCase()}`.trim(), exam && showDate(exam.date)]) || 'An exam', current: read(exam) };
    }
    case 'subject':
      return { name: subjectName(id) ?? 'Unknown subject', current: read(saved.subjects.find((subject) => subject.id === id)) };
    case 'calendar':
      return { name: showDate(id), current: saved.events?.[id] ?? '' };
    case 'profile':
      return { name: 'Your profile', current: read(saved.profile) };
    case 'settings':
      return { name: 'Your settings', current: read(saved.preferences) };
  }
}

function describeChange(change: ActionChange, saved: ActionSnapshot): RowText {
  const { name, current } = findChanged(change, saved);
  if (change.operation === 'delete') return { title: name, note: change.target === 'calendar' ? 'Clear the holiday or exam day' : 'Delete' };
  return { title: name, note: describeFieldChange(change, current) };
}

/** The note line of a row that needs a look: "Mon 11:00 AM, clashes with Physics". */
export function describeProblem(draft: AcademicActionDraft, { section, index, short }: RowProblem): string {
  if (section !== 'classes') return short.charAt(0).toUpperCase() + short.slice(1);
  const { day, date, start } = draft.classes[index];
  const when = date ? showDate(date) : day === null ? null : DAY_SHORT_NAMES[day];
  return join([join([when, isTime(start) && showTime(start)]).replace(', ', ' '), short]);
}

/** One name line and one note line for every kind of row. */
export function describeRow(draft: AcademicActionDraft, section: SectionKey, index: number, saved: ActionSnapshot): RowText {
  switch (section) {
    case 'subjects': {
      const { id, name, code, credits, type, faculty } = draft.subjects[index];
      return {
        title: name || 'Subject without a name',
        note: join([id ? 'Update' : 'New', code, credits !== null && `${credits} ${credits === 1 ? 'credit' : 'credits'}`, type && getFieldText('subjects', 'type', type).toLowerCase(), faculty]),
      };
    }
    case 'classes':
      return describeClass(draft.classes[index]);
    case 'results': {
      const { subject, credits, marks, maxMarks, grade, gradePoint } = draft.results[index];
      return {
        title: subject || 'Result without a subject',
        note: join([credits !== null && `${credits} credits`, marks !== null && `${marks} of ${maxMarks ?? '?'}`, grade && `grade ${grade}`, gradePoint !== null && `${gradePoint} points`]) || 'Nothing read yet',
      };
    }
    case 'assignments': {
      const { title, subject, date, priority } = draft.assignments[index];
      return { title: title || 'Assignment without a title', note: join([subject, `due ${showDate(date)}`, priority && `${priority} priority`]) };
    }
    case 'exams': {
      const { subject, type, date, start, room } = draft.exams[index];
      return { title: `${subject || 'No subject'} ${getExamTypeLabel(type).toLowerCase()}`, note: join([showDate(date), start && showTime(start), room]) };
    }
    case 'attendance': {
      const { subject, status, date, start } = draft.attendance[index];
      return { title: subject || 'No subject', note: join([getFieldText('attendance', 'status', status), showDate(date), start && showTime(start)]) };
    }
    case 'attendanceRanges':
      return describeRange(draft.attendanceRanges[index]);
    case 'changes':
      return describeChange(draft.changes[index], saved);
  }
}
