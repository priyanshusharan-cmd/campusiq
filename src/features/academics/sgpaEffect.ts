import { calculateSGPAImpact } from '@/lib/gradingEngine';
import type { GradeBoundary, GradeScheme } from '@/types';

export interface SgpaEffect {
  /** What the subject adds to the SGPA at this grade, and with the top grade. */
  adds: number;
  most: number;
  /** What one grade lower costs. Null at the lowest grade. */
  oneGradeLower: number | null;
}

/** How much one subject moves the semester's SGPA. Null when it carries no credits. */
export function getSgpaEffect(credits: number, semesterCredits: number, grade: GradeBoundary, scheme: GradeScheme): SgpaEffect | null {
  if (credits <= 0 || semesterCredits <= 0) return null;
  const points = scheme.boundaries.map(({ gradePoints }) => gradePoints);
  const impactOf = (gradePoints: number) => calculateSGPAImpact(credits, semesterCredits, gradePoints, Math.max(...points));
  const lower = points.filter((value) => value < grade.gradePoints);
  const { predictedContribution, maxContribution } = impactOf(grade.gradePoints);
  return {
    adds: predictedContribution,
    most: maxContribution,
    oneGradeLower: lower.length > 0 ? predictedContribution - impactOf(Math.max(...lower)).predictedContribution : null,
  };
}
