// CampusIQ — SGPA projection
// An honest estimate of this semester's SGPA, with what it assumes.

import type { GradeEntry, GradeScheme, Subject } from '@/types';
import { calcSGPA, type GradingSettings } from './gradeUtils';
import {
  calculateSubjectBounds,
  getSubjectComponents,
  getSubjectGrade,
  projectSubjectScore,
  type ScoreBasis,
} from './gradingEngine';

export interface SgpaProjection {
  /** Null when there is nothing to base an estimate on. */
  value: number | null;
  /** The highest SGPA still possible. Null when no subject carries credits. */
  best: number | null;
  /**
   * - `final`: the result is in, or every test of every subject is marked
   * - `targets`: assumes the student reaches the target marks they set; other tests follow their pace
   * - `pace`: assumes whatever is pending goes like the tests already marked
   * - `none`: no marks and no targets yet
   */
  basis: ScoreBasis | 'none';
  /** Subjects with at least one mark. */
  assessedSubjects: number;
  /** Subjects `value` is worked out from: those with a mark or a target. */
  includedSubjects: number;
  /** Subjects that carry credits. */
  totalSubjects: number;
}

export interface SgpaProjectionInput {
  subjects: Subject[];
  scheme: GradeScheme;
  settings?: GradingSettings;
  /** The semester's actual SGPA, once its results are in. */
  finalSgpa?: number;
}

type SubjectResult = Pick<GradeEntry, 'gradePoint' | 'credits'>;

interface SubjectOutlook {
  /** The highest result still possible. */
  best: SubjectResult;
  /** Null when the subject has neither marks nor targets. */
  expected: (SubjectResult & { basis: ScoreBasis; hasMarks: boolean }) | null;
}

function getSubjectOutlook(subject: Subject, scheme: GradeScheme, settings?: GradingSettings): SubjectOutlook {
  const components = getSubjectComponents(subject, settings);
  const toResult = (score: number): SubjectResult => ({
    credits: subject.credits,
    gradePoint: getSubjectGrade(components, score, scheme).gradePoints,
  });
  const projection = projectSubjectScore(components, subject.targetMarks);
  return {
    best: toResult(calculateSubjectBounds(components, {}).ceiling),
    expected: projection && { ...toResult(projection.score), basis: projection.basis, hasMarks: projection.hasMarks },
  };
}

function getOverallBasis(bases: ScoreBasis[], totalSubjects: number): SgpaProjection['basis'] {
  if (bases.length === 0) return 'none';
  if (bases.includes('targets')) return 'targets';
  const isEverythingMarked = bases.length === totalSubjects && bases.every((basis) => basis === 'final');
  return isEverythingMarked ? 'final' : 'pace';
}

export function projectSgpa({ subjects, scheme, settings, finalSgpa }: SgpaProjectionInput): SgpaProjection {
  const outlooks = subjects
    .filter(({ credits }) => credits > 0)
    .map((subject) => getSubjectOutlook(subject, scheme, settings));
  const expected = outlooks.map((outlook) => outlook.expected).filter((result) => result !== null);
  const counts = {
    assessedSubjects: expected.filter(({ hasMarks }) => hasMarks).length,
    includedSubjects: expected.length,
    totalSubjects: outlooks.length,
  };

  if (finalSgpa !== undefined) return { value: finalSgpa, best: finalSgpa, basis: 'final', ...counts };
  return {
    value: expected.length > 0 ? calcSGPA(expected) : null,
    best: outlooks.length > 0 ? calcSGPA(outlooks.map(({ best }) => best)) : null,
    basis: getOverallBasis(expected.map(({ basis }) => basis), outlooks.length),
    ...counts,
  };
}

/** An estimate with one decimal. Cut off, not rounded, so it never promises more than there is. */
export function formatEstimate(sgpa: number): string {
  const cut = Math.floor(sgpa * 10 + 1e-9) / 10;
  return cut === 10 ? '10' : cut.toFixed(1);
}

/** This semester's SGPA as every screen and report shows it: exact once it is final, otherwise an estimate. */
export function formatProjectedSgpa({ value, basis }: Pick<SgpaProjection, 'value' | 'basis'>): string {
  if (value === null) return '–';
  return basis === 'final' ? value.toFixed(2) : formatEstimate(value);
}
