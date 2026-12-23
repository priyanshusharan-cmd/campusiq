// CampusIQ — GPA Calculation Utilities

import type { GradeEntry, GradeLetter, GradeScheme } from '@/types';

// Calculate SGPA from grade entries
export function calcSGPA(entries: Pick<GradeEntry, 'gradePoint' | 'credits'>[]): number {
  if (entries.length === 0) return 0;

  let totalCredits = 0;
  let totalWeightedPoints = 0;

  for (const entry of entries) {
    totalCredits += entry.credits;
    totalWeightedPoints += entry.gradePoint * entry.credits;
  }

  if (totalCredits === 0) return 0;
  return Math.round((totalWeightedPoints / totalCredits) * 100) / 100;
}

// Calculate CGPA from array of SGPAs with credits
export function calcCGPA(semesters: { sgpa: number; credits: number }[]): number {
  const validSemesters = semesters.filter(s => s.sgpa >= 0 && s.credits > 0);
  if (validSemesters.length === 0) return 0;

  let totalCredits = 0;
  let totalWeightedPoints = 0;

  for (const sem of validSemesters) {
    totalCredits += sem.credits;
    totalWeightedPoints += sem.sgpa * sem.credits;
  }

  if (totalCredits === 0) return 0;
  return Math.round((totalWeightedPoints / totalCredits) * 100) / 100;
}

// Convert CGPA to percentage (approximate)
export function cgpaToPercentage(cgpa: number): number {
  return Math.max(0, Math.round((cgpa - 0.75) * 10 * 100) / 100);
}

// Calculate required SGPA to hit a target CGPA given completed credits & current semester credits
// Formula: Required SGPA = (Target CGPA × Total credits after semester − Current CGPA × Completed credits) / Current semester credits
export function calcTargetSGPA(
  currentCGPA: number,
  targetCGPA: number,
  completedCredits: number,
  currentSemesterCredits: number
): { requiredSGPA: number; isAchievable: boolean; maxPossibleCGPA: number } {
  if (currentSemesterCredits <= 0) {
    return { requiredSGPA: 0, isAchievable: false, maxPossibleCGPA: currentCGPA };
  }
  const totalCredits = completedCredits + currentSemesterCredits;
  const maxPossibleSGPA = 10.0;
  const maxPossibleCGPA = Math.round(((currentCGPA * completedCredits + maxPossibleSGPA * currentSemesterCredits) / totalCredits) * 100) / 100;
  
  const requiredSGPA = (targetCGPA * totalCredits - currentCGPA * completedCredits) / currentSemesterCredits;
  // Below zero means the target is already secured, whatever this semester brings.
  const roundedRequiredSGPA = Math.max(0, Math.round(requiredSGPA * 100) / 100);
  
  return {
    requiredSGPA: roundedRequiredSGPA,
    isAchievable: roundedRequiredSGPA <= maxPossibleSGPA,
    maxPossibleCGPA
  };
}

// Get GPA quality label
export function getGPALabel(gpa: number): string {
  if (gpa >= 9.5) return 'Outstanding';
  if (gpa >= 9.0) return 'Excellent';
  if (gpa >= 8.0) return 'Very good';
  if (gpa >= 7.0) return 'Good';
  if (gpa >= 6.0) return 'Above average';
  if (gpa >= 5.0) return 'Average';
  if (gpa >= 4.0) return 'Below average';
  return 'Needs improvement';
}

// ─── Grading Settings Interface ─────────────────────────────────────────────────
// This is the shape of settings that the calculation functions expect.

export interface GradingSettings {
  // Theory config
  cieCount: number;
  cieBestOf: number;
  cieMaxMarks: number;
  aatEnabled: boolean;
  aatMaxMarks: number;
  maxInternalMarks: number;
  maxExternalMarks: number;

  // Practical config
  labCieCount: number;
  labCieBestOf: number;
  labCieMaxMarks: number;
  labAatEnabled: boolean;
  labAatMaxMarks: number;
  labComponentMarks: number;
  labMaxInternalMarks: number;
  labMaxExternalMarks: number;
}

// Get grade point from letter
export function gradeToPoint(grade: GradeLetter, scheme?: GradeScheme): number {
  if (scheme) {
    const boundary = scheme.boundaries.find(b => b.gradeLetter === grade);
    if (boundary) return boundary.gradePoints;
  }
  
  const scale: Record<string, number> = {
    'S': 10, 'O': 10, 'A+': 9, 'A': 9, 'B+': 8, 'B': 8, 'C': 7, 'D': 6, 'E': 4, 'P': 4, 'F': 0,
  };
  return scale[grade] ?? 0;
}
