/** Which grade to aim for in each subject so that the semester reaches a target SGPA. */

import { calcSGPA } from '@/lib/gradeUtils';
import type { GradeOption, SubjectNeeds } from './subjectNeeds';

/**
 * - `even`: the same share of the open marks in every subject
 * - `fewest`: the smallest number of extra marks in total, however unevenly spread
 */
export type PlanStyle = 'even' | 'fewest';

interface SubjectGoal {
  needs: SubjectNeeds;
  goal: GradeOption;
}

export interface SemesterPlan {
  /** The SGPA these goals add up to. It can be a little above the target, because grades come in steps. */
  sgpa: number;
  /** For `even`: the share of open marks to score in every subject, from 0 to 1. Subjects that need more to pass get more. */
  share: number | null;
  goals: SubjectGoal[];
}

const POINTS_PRECISION = 100;

const sgpaOf = (goals: readonly SubjectGoal[]) =>
  calcSGPA(goals.map(({ needs, goal }) => ({ gradePoint: goal.grade.gradePoints, credits: needs.subject.credits })));

/** The share of the open marks a grade takes, from 0 to 1. */
export const shareOf = ({ needed }: GradeOption, { open }: SubjectNeeds) => (needed === 0 ? 0 : needed / open);

const bestOption = ({ options }: SubjectNeeds) => options[options.length - 1];

/** Every subject should at least be passed, whatever the rest of the plan looks like. */
function getPassingOptions(needs: SubjectNeeds): GradeOption[] {
  const passing = needs.options.filter(({ grade }) => grade.gradePoints > 0);
  return passing.length > 0 ? passing : [bestOption(needs)];
}

function planEvenly(subjects: readonly SubjectNeeds[], target: number): SemesterPlan {
  const planAt = (share: number): SemesterPlan => {
    const goals = subjects.map((needs) => {
      const options = getPassingOptions(needs);
      return { needs, goal: options.findLast((option) => shareOf(option, needs) <= share) ?? options[0] };
    });
    return { sgpa: sgpaOf(goals), share, goals };
  };
  // The SGPA only rises where some subject reaches its next grade, so only those shares need checking.
  const shares = [...new Set(subjects.flatMap((needs) => needs.options.map((option) => shareOf(option, needs))))].sort((a, b) => a - b);
  const plans = shares.map(planAt);
  return plans.find(({ sgpa }) => sgpa >= target) ?? plans[plans.length - 1];
}

interface Route {
  /** Grade points times credits so far. */
  points: number;
  /** Share of the course to be won, summed over the subjects so far. */
  effort: number;
  goals: SubjectGoal[];
}

/** Keeps the cheapest way to every possible number of points, one subject at a time. */
function findRoutes(subjects: readonly SubjectNeeds[]): Route[] {
  let routes: Route[] = [{ points: 0, effort: 0, goals: [] }];
  for (const needs of subjects) {
    const cheapest = new Map<number, Route>();
    for (const route of routes) {
      for (const goal of getPassingOptions(needs)) {
        const points = Math.round((route.points + goal.grade.gradePoints * needs.subject.credits) * POINTS_PRECISION) / POINTS_PRECISION;
        const effort = route.effort + shareOf(goal, needs) * (needs.possible - needs.secured);
        const known = cheapest.get(points);
        if (!known || effort < known.effort) cheapest.set(points, { points, effort, goals: [...route.goals, { needs, goal }] });
      }
    }
    routes = [...cheapest.values()];
  }
  return routes;
}

function planFewestMarks(subjects: readonly SubjectNeeds[], target: number): SemesterPlan {
  const routes = findRoutes(subjects).map((route) => ({ ...route, sgpa: sgpaOf(route.goals) }));
  const reaching = routes.filter(({ sgpa }) => sgpa >= target);
  const isBetter = (a: Route, b: Route) => (a.effort === b.effort ? a.points > b.points : a.effort < b.effort);
  const chosen = reaching.length > 0
    ? reaching.reduce((best, route) => (isBetter(route, best) ? route : best))
    : routes.reduce((best, route) => (route.points > best.points ? route : best));
  return { sgpa: chosen.sgpa, share: null, goals: chosen.goals };
}

/** Falls back to the best grades still possible when the target is out of reach. */
export function planSemester(subjects: readonly SubjectNeeds[], target: number, style: PlanStyle): SemesterPlan {
  if (subjects.length === 0) return { sgpa: 0, share: null, goals: [] };
  return style === 'even' ? planEvenly(subjects, target) : planFewestMarks(subjects, target);
}

export const TARGET_STEP = 0.1;
/** Below this there is nothing to plan: a pass in every subject is already more. */
export const LOWEST_TARGET = 4;
const TARGET_WITHOUT_MARKS = 8;

/** The highest target an SGPA covers: rounded down to a step. */
export const getTargetLimit = (sgpa: number) => Math.floor(sgpa * 10 + 1e-9) / 10;

/** The first target is where the student is heading anyway, so the plan starts from realistic marks. */
export const suggestTarget = (expected: number | null, best: number) => Math.min(getTargetLimit(expected ?? TARGET_WITHOUT_MARKS), getTargetLimit(best));
