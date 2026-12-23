// Campora — Academic Types

import type { ID } from './common';

export type GradeLetter = 'O' | 'A+' | 'A' | 'B+' | 'B' | 'C' | 'P' | 'F';

export interface GradeEntry {
  id: ID;
  semesterId: ID;
  subjectId: ID;
  grade: GradeLetter;
  gradePoint: number;
  credits: number;
}

export interface Semester {
  id: ID;
  name: string;         // "Semester 3"
  number: number;
  startDate?: string;
  endDate?: string;
  sgpa?: number;
  totalCredits?: number;
  backlogCount?: number;
  backlogCredits?: number;
  isCurrent: boolean;
  sgpaSubjects?: {
    id: string;
    name: string;
    code: string;
    credits: string;
    totalMarks: string;
    gradePoint: string;
    gradeLetter?: string;
  }[];
  hiddenSgpaSubjects?: string[];
}

// Indian 10-point CGPA Scale
export const GRADE_SCALE: Record<GradeLetter, number> = {
  'O': 10,
  'A+': 9,
  'A': 8,
  'B+': 7,
  'B': 6,
  'C': 5,
  'P': 4,
  'F': 0,
} as const;

export const GRADE_LETTERS: GradeLetter[] = ['O', 'A+', 'A', 'B+', 'B', 'C', 'P', 'F'];
