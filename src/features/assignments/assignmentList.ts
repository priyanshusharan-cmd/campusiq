import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { isRealDate } from '@/features/create/routeParams';
import type { Assignment, Priority, Subject } from '@/types';

export type AssignmentFilter = 'pending' | 'completed';

export interface AssignmentItem {
  assignment: Assignment;
  subject: Subject;
}

/** This semester's assignments: pending ones by due date, completed ones latest first. */
export function listAssignments(assignments: readonly Assignment[], subjects: readonly Subject[], filter: AssignmentFilter): AssignmentItem[] {
  const direction = filter === 'pending' ? 1 : -1;
  return assignments
    .filter(({ status }) => (status === 'completed') === (filter === 'completed'))
    .flatMap((assignment) => {
      const subject = subjects.find(({ id }) => id === assignment.subjectId);
      return subject ? [{ assignment, subject }] : [];
    })
    .sort((a, b) => direction * a.assignment.dueDate.localeCompare(b.assignment.dueDate));
}

interface DueText {
  text: string;
  /** Due today or late. */
  isUrgent: boolean;
}

export function describeDue(dueDate: string, now: Date): DueText {
  // Older versions saved whatever was typed, so a date may not be one.
  if (!isRealDate(dueDate)) return { text: 'No due date yet', isUrgent: false };
  const date = parseISO(dueDate);
  const days = differenceInCalendarDays(date, now);
  if (days < 0) return { text: days === -1 ? '1 day late' : `${-days} days late`, isUrgent: true };
  if (days === 0) return { text: 'Due today', isUrgent: true };
  if (days === 1) return { text: 'Due tomorrow', isUrgent: false };
  return { text: `Due ${format(date, days < 7 ? 'EEEE' : 'EEE d MMM')}`, isUrgent: false };
}

/** "Due Friday, Data Structures, high priority". Medium is the usual priority, so it goes without saying. */
export function describeAssignment({ assignment, subject }: AssignmentItem, now: Date): DueText {
  const { dueDate, priority, status } = assignment;
  if (status === 'completed') {
    const wasDue = isRealDate(dueDate) ? `Was due ${format(parseISO(dueDate), 'd MMM')}` : null;
    return { text: [wasDue, subject.name].filter(Boolean).join(', '), isUrgent: false };
  }
  const { text, isUrgent } = describeDue(dueDate, now);
  return { text: [text, subject.name, priority === 'medium' ? null : `${priority} priority`].filter(Boolean).join(', '), isUrgent };
}

export const PRIORITY_LABELS: Record<Priority, string> = { low: 'Low', medium: 'Medium', high: 'High' };

/** The one line under the title: what needs attention first. */
export function summarizePending(items: readonly AssignmentItem[], now: Date): string {
  const daysLeft = items.filter(({ assignment }) => isRealDate(assignment.dueDate)).map(({ assignment }) => differenceInCalendarDays(parseISO(assignment.dueDate), now));
  const late = daysLeft.filter((days) => days < 0).length;
  const soon = daysLeft.filter((days) => days >= 0 && days < 7).length;
  if (late > 0) return soon > 0 ? `${late} late, ${soon} more due within a week` : `${late} late`;
  return soon > 0 ? `${soon} due within a week` : 'Nothing due within a week';
}
