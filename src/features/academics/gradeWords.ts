/** The words around grades and SGPAs. */

import { formatEstimate, type SgpaProjection } from '@/lib/sgpaProjection';
import { formatMarks } from '@/lib/assessments';
import { shareOf, type PlanStyle, type SemesterPlan } from './semesterPlan';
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

/** Marks so far and the highest total still possible, out of 100. */
export function describeStanding({ secured, possible, open }: SubjectNeeds): string {
  if (open === 0) return `${formatMarks(secured)} out of 100`;
  return secured === 0 ? 'No marks yet' : `${formatMarks(secured)} so far, ${formatMarks(possible)} at best`;
}

/** What to score in one subject: "42 of 50 for" an "A". */
export function describeGoal({ open }: SubjectNeeds, { grade, needed }: GradeOption): GradeText {
  const letter = grade.gradeLetter;
  if (grade.gradePoints === 0) return { text: open > 0 ? "can't pass any more" : 'not passed', letter, isProblem: true };
  if (needed === 0) return { text: open > 0 ? 'already safe' : 'all marks in', letter, isProblem: false };
  return { text: `${formatMarks(needed)} of ${formatMarks(open)} for`, letter, isProblem: false };
}

interface PlanContext {
  plan: SemesterPlan;
  style: PlanStyle;
  target: number;
  /** The highest target that can be chosen. */
  limit: number;
  /** The target the student picked earlier, when new marks have put it out of reach. */
  lostTarget: number | null;
}

/** How the plan spreads the work, in one line. */
export function describePlan({ plan, style, target, limit, lostTarget }: PlanContext): string {
  if (lostTarget !== null) return `${lostTarget.toFixed(1)} is out of reach now. ${limit.toFixed(1)} is the most you can still get.`;
  if (plan.goals.every(({ goal }) => goal.needed === 0)) return 'Your marks so far are already enough.';
  const most = target === limit ? ' It is the most you can still get.' : '';
  if (style === 'fewest') return `The fewest extra marks that get you there.${most}`;
  // Rounded before rounding up, so that 0.84 stored as 0.8400000001 stays 84.
  const share = plan.share ?? 0;
  if (share === 0) return 'Just enough to pass every subject.';
  const percent = Math.ceil(Math.round(share * 1000) / 10);
  const someNeedMore = plan.goals.some(({ needs, goal }) => shareOf(goal, needs) > share);
  return `Up to ${percent}% of the marks left in each subject${someNeedMore ? ', more where a pass needs it' : ''}.${most}`;
}
