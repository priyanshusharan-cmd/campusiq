import { isRealDate } from '@/features/create/routeParams';
import type { Assignment, ID, Priority } from '@/types';

export interface AssignmentDraft {
  title: string;
  subjectId: ID;
  /** Empty until a date is chosen. */
  dueDate: string;
  priority: Priority;
  notes: string;
}

type AssignmentErrors = Partial<Record<'title' | 'subjectId' | 'dueDate', string>>;

export function validateAssignment({ title, subjectId, dueDate }: AssignmentDraft): AssignmentErrors {
  const errors: AssignmentErrors = {};
  if (!title.trim()) errors.title = 'Give the assignment a title.';
  if (!subjectId) errors.subjectId = 'Choose a subject.';
  if (!isRealDate(dueDate)) errors.dueDate = 'Choose the date it is due.';
  return errors;
}

export const toAssignmentDraft = ({ title, subjectId, dueDate, priority, notes }: Assignment): AssignmentDraft => ({
  title,
  subjectId,
  dueDate: isRealDate(dueDate) ? dueDate : '',
  priority,
  notes: notes ?? '',
});

export const toAssignmentData = (draft: AssignmentDraft) => ({ ...draft, title: draft.title.trim(), notes: draft.notes.trim() || undefined });
