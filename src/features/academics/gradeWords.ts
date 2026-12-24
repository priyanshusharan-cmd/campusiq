/** The words around grades and SGPAs. */

import { formatEstimate, type SgpaProjection } from '@/lib/sgpaProjection';
import { formatMarks } from '@/lib/assessments';
import type { GradeOption, SubjectNeeds } from './subjectNeeds';

/** "an A" but "a B": goes by how the letter sounds. */
export const withArticle = (grade: string) => `${/^[AEFHILMNORSX]/i.test(grade) ? 'an' : 'a'} ${grade}`;

/** Marks out of 100 in a list, where decimals would only distract. Cut off like every estimate. */
export const formatWholeMarks = (percent: number) => String(Math.floor(percent + 1e-9));

/** What an estimate assumes about the marks that are not in yet. */
export const BASIS_WORDS: Record<SgpaProjection['basis'], string> = {
  final: 'all your marks are in',
  targets: 'at your target marks',
  pace: 'at your current scores',
  none: 'add your first marks to see it',
};

/** What an expected SGPA rests on and how high it can still go: "at your current scores, 9.5 at best". */
export function describeProjection({ best, basis, includedSubjects, totalSubjects }: SgpaProjection): string {
  if (basis === 'none' || basis === 'final') return BASIS_WORDS[basis];
  const scope = includedSubjects < totalSubjects ? ` in ${includedSubjects} of ${totalSubjects} subjects` : '';
  return `${BASIS_WORDS[basis]}${scope}${best === null ? '' : `, ${formatEstimate(best)} at best`}`;
}

export interface GradeText {
  /** Reads into the grade letter next to it, such as "heading for 86". */
  text: string;
  letter: string;
  isProblem: boolean;
}

/** Where a subject is heading. */
export function describeExpected({ expected, open }: SubjectNeeds): GradeText {
  if (!expected) return { text: 'no marks yet', letter: '–', isProblem: false };
  return {
    text: `${open > 0 ? 'heading for' : 'you have'} ${formatWholeMarks(expected.percent)}`,
    letter: expected.grade.gradeLetter,
    isProblem: false,
  };
}

/** What to score in one subject: "42 of 50 for" an "A". */
export function describeGoal({ open }: SubjectNeeds, { grade, needed }: GradeOption): GradeText {
  const letter = grade.gradeLetter;
  if (grade.gradePoints === 0) return { text: open > 0 ? "can't pass any more" : 'not passed', letter, isProblem: true };
  if (needed === 0) return { text: open > 0 ? 'already safe' : 'all marks in', letter, isProblem: false };
  return { text: `${formatMarks(needed)} of ${formatMarks(open)} for`, letter, isProblem: false };
}

/** Says so when new marks have put the target the student picked out of reach. */
export function describeLostTarget({ lostTarget, limit }: { lostTarget: number | null; limit: number }): string | undefined {
  return lostTarget === null ? undefined : `${lostTarget.toFixed(1)} is out of reach now. ${limit.toFixed(1)} is the most you can still get.`;
}
