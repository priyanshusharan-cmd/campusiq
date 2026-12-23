import type { ID } from './common';

export type ExamType = 'midsem' | 'endsem' | 'quiz' | 'viva' | 'practical' | 'assignment';

export interface Exam {
  id: ID;
  subjectId: ID;
  type: ExamType;
  date: string;          // "2026-09-19"
  startTime?: string;    // "09:00"
  room?: string;
  notes?: string;
  syllabus?: string;
}
