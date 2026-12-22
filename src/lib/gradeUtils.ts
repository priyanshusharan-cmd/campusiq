// CampusIQ — GPA Calculation Utilities

import type { GradeEntry, GradeLetter, Subject, GradeScheme } from '@/types';
import { getGradeBoundary } from './gradingEngine';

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
  if (gpa >= 8.0) return 'Very Good';
  if (gpa >= 7.0) return 'Good';
  if (gpa >= 6.0) return 'Above Average';
  if (gpa >= 5.0) return 'Average';
  if (gpa >= 4.0) return 'Below Average';
  return 'Needs Improvement';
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

// ─── Calculate Aggregated Internal Marks ────────────────────────────────────────
// Handles both Theory and Practical subjects with proper clamping to max marks.

export function calculateAggregatedInternal(
  sub: Subject,
  settings: GradingSettings
): number {
  let total = 0;

  // If the user just entered a direct internal total (no detailed marks), use it.
  const hasNoDetailedMarks =
    (!sub.cieMarks || sub.cieMarks.length === 0) &&
    (!sub.labInternalMarks || sub.labInternalMarks.length === 0) &&
    sub.aatMarks === undefined;
  if (sub.internalMarks !== undefined && hasNoDetailedMarks) {
    return sub.internalMarks;
  }

  const isLab = sub.type === 'lab';

  // ── CIE Component ──
  const cieCount = isLab ? settings.labCieCount : settings.cieCount;
  const cieBestOf = isLab ? settings.labCieBestOf : settings.cieBestOf;
  const cieMax = isLab ? settings.labCieMaxMarks : settings.cieMaxMarks;

  if (cieCount > 0 && sub.cieMarks && sub.cieMarks.length > 0) {
    const validScores = sub.cieMarks
      .filter(s => s !== undefined && !isNaN(s))
      .map(s => Math.min(cieMax, Math.max(0, s))); // Clamp to bounds

    // Sort descending, take best N
    validScores.sort((a, b) => b - a);
    const topScores = validScores.slice(0, Math.min(cieBestOf, validScores.length));

    if (topScores.length > 0) {
      total += topScores.reduce((a, b) => a + b, 0);
    }
  }

  // ── AAT Component ──
  const aatEnabled = isLab ? settings.labAatEnabled : settings.aatEnabled;
  const aatMax = isLab ? settings.labAatMaxMarks : settings.aatMaxMarks;
  if (aatEnabled && sub.aatMarks !== undefined && !isNaN(sub.aatMarks)) {
    total += Math.min(aatMax, Math.max(0, sub.aatMarks));
  }

  // ── Lab Component (Practical subjects only) ──
  if (isLab) {
    // Lab internal marks — just a single lab exam mark
    if (sub.labInternalMarks && sub.labInternalMarks.length > 0) {
      const labMark = sub.labInternalMarks[0];
      if (labMark !== undefined && !isNaN(labMark)) {
        total += Math.min(settings.labComponentMarks, Math.max(0, labMark));
      }
    }
    return Math.min(settings.labMaxInternalMarks, Math.round(total * 100) / 100);
  }

  return Math.min(settings.maxInternalMarks, Math.round(total * 100) / 100);
}

// Get GPA emoji
export function getGPAEmoji(gpa: number): string {
  if (gpa >= 9.0) return '🌟';
  if (gpa >= 8.0) return '📈';
  if (gpa >= 7.0) return '👍';
  if (gpa >= 6.0) return '📊';
  if (gpa >= 5.0) return '💪';
  return '📚';
}

// Get GPA color
export function getGPAColor(gpa: number): string {
  if (gpa >= 9.0) return '#10B981';
  if (gpa >= 8.0) return '#0EA5E9';
  if (gpa >= 7.0) return '#7C5CFC';
  if (gpa >= 6.0) return '#F59E0B';
  if (gpa >= 5.0) return '#F97316';
  return '#F43F5E';
}

// Calculate total credits from grade entries
export function calcTotalCredits(entries: GradeEntry[]): number {
  return entries.reduce((sum, e) => sum + e.credits, 0);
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

export function marksToGradePoint(marks: number, scheme?: GradeScheme): number {
  if (scheme) return getGradeBoundary(scheme, marks).gradePoints;
  
  if (marks >= 90) return 10;
  if (marks >= 80) return 9;
  if (marks >= 70) return 8;
  if (marks >= 60) return 7;
  if (marks >= 50) return 6;
  if (marks >= 40) return 4;
  return 0;
}

export function getMinMarksForGradePoint(gp: number, scheme: GradeScheme): number {
  const sorted = [...scheme.boundaries].sort((a, b) => a.gradePoints - b.gradePoints); // ascending
  const exact = sorted.find(b => b.gradePoints === gp);
  if (exact) return exact.minMarks;

  // Find the smallest real grade point that is still >= the requested one
  const nextReal = sorted.find(b => b.gradePoints >= gp);
  if (nextReal) return nextReal.minMarks;

  // Requested grade point is above the highest grade in the scheme
  return sorted[sorted.length - 1]?.minMarks ?? 100;
}

export interface SubjectGoalTarget {
  subjectId: string;
  internalMarks: number;
  labMarks: number;
  credits: number;
  targetGradePoint: number;
  requiredExternal: number;
  totalSubjectMax: number;
}

/** Keeps floating-point noise from asking for one more grade than the target needs. */
const POINTS_TOLERANCE = 1e-6;

/** Below this grade point a subject is failed on the 10-point scale. */
const PASS_GRADE_POINT = 4;

/** Marks still needed in the exam to reach a grade point. */
function getRequiredExternal(existingMarks: number, totalSubjectMax: number, gradePoint: number, scheme: GradeScheme): number {
  // Multiplied before dividing: (55 / 100) * 100 is 55.00000000000001, which would round up to 56.
  const requiredTotal = Math.ceil((getMinMarksForGradePoint(gradePoint, scheme) * totalSubjectMax) / 100);
  return Math.max(0, requiredTotal - existingMarks);
}

/**
 * Exam marks each subject needs for a target SGPA. Every subject starts at a pass; then the grade that
 * costs the fewest extra marks per grade point gained is raised, until the target is met.
 * `requiredExternal` is Infinity for every subject when the target is out of reach.
 */
export function calculateRequiredExternals(
  subjects: { id: string; type: string; internalMarks: number; labMarks: number; credits: number }[],
  targetSGPA: number,
  settings: GradingSettings,
  gradeScheme: GradeScheme
): SubjectGoalTarget[] {
  if (subjects.length === 0) return [];

  const gradePoints = [...new Set(gradeScheme.boundaries.map((boundary) => boundary.gradePoints))].sort((a, b) => a - b);
  const passGradePoint = gradePoints.find((gradePoint) => gradePoint >= PASS_GRADE_POINT) ?? PASS_GRADE_POINT;
  const maxExternalOf = (type: string) => (type === 'lab' ? settings.labMaxExternalMarks : settings.maxExternalMarks);
  const maxInternalOf = (type: string) => (type === 'lab' ? settings.labMaxInternalMarks : settings.maxInternalMarks);

  const targets = subjects.map(({ id, type, internalMarks, labMarks, credits }) => {
    const totalSubjectMax = maxInternalOf(type) + maxExternalOf(type);
    return {
      subjectId: id,
      internalMarks,
      labMarks,
      credits,
      targetGradePoint: passGradePoint,
      requiredExternal: getRequiredExternal(internalMarks + labMarks, totalSubjectMax, passGradePoint, gradeScheme),
      totalSubjectMax,
      type,
    };
  });

  /** The next grade up for a subject, or null when it is at the top or needs more than full exam marks. */
  const getUpgrade = (target: (typeof targets)[number]) => {
    const gradePoint = gradePoints.find((candidate) => candidate > target.targetGradePoint);
    if (gradePoint === undefined || target.credits <= 0) return null;
    const requiredExternal = getRequiredExternal(target.internalMarks + target.labMarks, target.totalSubjectMax, gradePoint, gradeScheme);
    if (requiredExternal > maxExternalOf(target.type)) return null;
    const pointsGained = (gradePoint - target.targetGradePoint) * target.credits;
    return { target, gradePoint, requiredExternal, pointsGained, cost: (requiredExternal - target.requiredExternal) / pointsGained };
  };

  const requiredPoints = targetSGPA * subjects.reduce((sum, subject) => sum + subject.credits, 0);
  let points = targets.reduce((sum, target) => sum + target.targetGradePoint * target.credits, 0);

  while (points < requiredPoints - POINTS_TOLERANCE) {
    const upgrades = targets.map(getUpgrade).filter((upgrade) => upgrade !== null);
    if (upgrades.length === 0) {
      targets.forEach((target) => { target.requiredExternal = Infinity; });
      break;
    }
    const cheapest = upgrades.reduce((best, upgrade) => (upgrade.cost < best.cost ? upgrade : best));
    cheapest.target.targetGradePoint = cheapest.gradePoint;
    cheapest.target.requiredExternal = cheapest.requiredExternal;
    points += cheapest.pointsGained;
  }

  return targets;
}
