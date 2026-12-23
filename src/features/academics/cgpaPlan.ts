/** What this semester has to bring for a target CGPA. */

import { calcCGPA, calcTargetSGPA } from '@/lib/gradeUtils';
import type { SemesterResult } from '@/lib/semesterResults';

interface CgpaPlanInput {
  /** Results of every other semester. */
  results: readonly SemesterResult[];
  /** Credits of this semester's subjects. */
  credits: number;
  target: number;
  /** The highest SGPA this semester's marks still allow. */
  bestSgpa: number;
}

export interface CgpaPlan {
  requiredSgpa: number;
  /** The CGPA with the best SGPA still possible. */
  highestCgpa: number;
  /**
   * - `safe`: any result this semester keeps the CGPA at the target
   * - `reachable`: the marks so far still allow the SGPA it needs
   * - `outOfReach`: not this semester
   */
  status: 'safe' | 'reachable' | 'outOfReach';
}

export function planCgpa({ results, credits, target, bestSgpa }: CgpaPlanInput): CgpaPlan {
  const completedCredits = results.reduce((sum, result) => sum + result.credits, 0);
  const { requiredSGPA } = calcTargetSGPA(calcCGPA([...results]), target, completedCredits, credits);
  const highestCgpa = calcCGPA([...results, { sgpa: bestSgpa, credits }]);
  const status = requiredSGPA === 0 ? 'safe' : requiredSGPA <= bestSgpa ? 'reachable' : 'outOfReach';
  return { requiredSgpa: requiredSGPA, highestCgpa, status };
}

/** A first target one step above today's CGPA. */
export const suggestCgpaTarget = (cgpa: number) => Math.min(10, (Math.floor(cgpa * 10 + 1e-9) + 1) / 10);
