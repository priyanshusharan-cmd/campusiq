import { isRealDate } from '@/features/create/routeParams';
import type { Exam, ExamType, ID } from '@/types';

export interface ExamDraft {
  subjectId: ID;
  type: ExamType;
  /** Empty until a date is chosen. */
  date: string;
  /** Empty when the time is not known. */
  startTime: string;
  room: string;
  syllabus: string;
  notes: string;
}

type ExamErrors = Partial<Record<'subjectId' | 'date', string>>;

export function validateExam({ subjectId, date }: ExamDraft): ExamErrors {
  const errors: ExamErrors = {};
  if (!subjectId) errors.subjectId = 'Choose a subject.';
  if (!isRealDate(date)) errors.date = 'Choose the date of the exam.';
  return errors;
}

export const toExamDraft = ({ subjectId, type, date, startTime = '', room = '', syllabus = '', notes = '' }: Exam): ExamDraft => ({
  subjectId,
  type,
  date: isRealDate(date) ? date : '',
  startTime,
  room,
  syllabus,
  notes,
});

export function toExamData({ startTime, room, syllabus, notes, ...required }: ExamDraft): Omit<Exam, 'id'> {
  const optional = (text: string) => text.trim() || undefined;
  return { ...required, startTime: optional(startTime), room: optional(room), syllabus: optional(syllabus), notes: optional(notes) };
}
