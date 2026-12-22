// Campusiq — Grading Logic Engine
import type { AssessmentComponent, GradeScheme, GradeBoundary } from '../types/grading';
import type { Subject } from '../types/subject';
import type { GradingSettings } from './gradeUtils';

/** Absorbs floating-point noise, so 69.99999999 counts as 70. It never rounds a real 69.9 up. */
const FLOAT_NOISE = 1e-9;

export function getGradeBoundary(scheme: GradeScheme, score: number): GradeBoundary {
  const highestFirst = [...scheme.boundaries].sort((a, b) => b.minMarks - a.minMarks);
  return highestFirst.find((boundary) => score + FLOAT_NOISE >= boundary.minMarks) ?? highestFirst[highestFirst.length - 1];
}

const isMarked = (component: AssessmentComponent): component is AssessmentComponent & { earnedMarks: number } =>
  component.earnedMarks != null; // Saved data can hold null for "not yet taken".

/** Marks converted to the component's share of the course total. */
function marksToScore(component: AssessmentComponent, marks: number): number {
  return component.maxMarks ? (marks / component.maxMarks) * component.weight : 0;
}

/** How many of a group's tests count towards its result. */
function countedTests(rule: AssessmentComponent['selectionRule'], testCount: number): number {
  const best = rule?.match(/^best_(\d+)$/);
  return best ? Math.min(Number(best[1]), testCount) : testCount;
}

interface WeightedScore {
  score: number;
  weight: number;
}

function sumScores(scores: WeightedScore[]): WeightedScore {
  return scores.reduce((sum, { score, weight }) => ({ score: sum.score + score, weight: sum.weight + weight }), { score: 0, weight: 0 });
}

const pickBest = (scores: WeightedScore[], count: number) => [...scores].sort((a, b) => b.score - a.score).slice(0, count);

/** Scores a component, applying each group's best-of rule. `scoreTest` gives the score of a single test. */
function scoreComponent(component: AssessmentComponent, scoreTest: (test: AssessmentComponent) => number): number {
  if (component.type === 'standalone') return scoreTest(component);
  const children = component.children ?? [];
  const scores = children.map((child) => ({ score: scoreComponent(child, scoreTest), weight: child.weight }));
  const best = sumScores(pickBest(scores, countedTests(component.selectionRule, children.length)));
  return best.weight === 0 ? 0 : (best.score / best.weight) * component.weight;
}

export function calculateComponentScore(component: AssessmentComponent, useMaxPossible: boolean = false, overrideEarned?: number): number {
  if (component.type === 'standalone' && overrideEarned !== undefined) return marksToScore(component, overrideEarned);
  return scoreComponent(component, (test) => {
    if (isMarked(test)) return marksToScore(test, test.earnedMarks);
    return useMaxPossible ? test.weight : 0;
  });
}

export function calculateTotalSubjectScore(components: AssessmentComponent[], useMaxPossible: boolean = false): number {
  return components.reduce((sum, comp) => sum + calculateComponentScore(comp, useMaxPossible), 0);
}

/** A score as an unrounded percentage of what the course is marked out of. */
export function calculateSubjectPercentage(components: AssessmentComponent[], score: number): number {
  const courseTotal = components.reduce((sum, component) => sum + component.weight, 0);
  return courseTotal > 0 ? (score / courseTotal) * 100 : 0;
}

/** The grade a score earns. Never rounded up first: 89.6% is not a 90. */
export function getSubjectGrade(components: AssessmentComponent[], score: number, scheme: GradeScheme): GradeBoundary {
  return getGradeBoundary(scheme, calculateSubjectPercentage(components, score));
}

/**
 * Score of a component in a simulation. Marks already earned always count.
 * Pending tests score 0 in `floor` and full marks in `ceiling`; in `simulated` they use
 * `simulatedMarks`, or full marks when the student has not picked any.
 */
export function calculateSimulatedComponentScore(
  component: AssessmentComponent, 
  simulatedMarks: Record<string, number>,
  mode: 'floor' | 'simulated' | 'ceiling'
): number {
  return scoreComponent(component, (test) => {
    if (isMarked(test)) return marksToScore(test, test.earnedMarks);
    if (mode === 'ceiling') return test.weight;
    if (mode === 'floor') return 0;
    return marksToScore(test, simulatedMarks[test.id] ?? test.maxMarks);
  });
}

export function calculateSubjectBounds(components: AssessmentComponent[], simulatedMarks: Record<string, number>) {
  const floor = components.reduce((sum, comp) => sum + calculateSimulatedComponentScore(comp, simulatedMarks, 'floor'), 0);
  const simulated = components.reduce((sum, comp) => sum + calculateSimulatedComponentScore(comp, simulatedMarks, 'simulated'), 0);
  const ceiling = components.reduce((sum, comp) => sum + calculateSimulatedComponentScore(comp, simulatedMarks, 'ceiling'), 0);
  
  return { floor, simulated, ceiling };
}

export type ScoreBasis = 'final' | 'targets' | 'pace';

export interface ScoreProjection {
  score: number;
  /**
   * What the pending tests were given: nothing is pending (`final`), the student's target marks
   * for at least one of them (`targets`), or the pace of the marks so far (`pace`).
   */
  basis: ScoreBasis;
  hasMarks: boolean;
}

const listTests = (component: AssessmentComponent): AssessmentComponent[] =>
  component.type === 'standalone' ? [component] : (component.children ?? []).flatMap(listTests);

/** Score and weight of the tests with known marks. In a best-of group, only as many as will count. */
function sumKnown(component: AssessmentComponent, getMarks: (test: AssessmentComponent) => number | undefined): WeightedScore {
  if (component.type === 'standalone') {
    const marks = getMarks(component);
    if (marks === undefined || !component.maxMarks) return { score: 0, weight: 0 };
    return { score: marksToScore(component, marks), weight: component.weight };
  }
  const children = component.children ?? [];
  const counted = countedTests(component.selectionRule, children.length);
  const known = children.map((child) => sumKnown(child, getMarks)).filter(({ weight }) => weight > 0);
  const best = pickBest(known, counted);
  const total = sumScores(best);
  if (total.weight === 0) return total;
  const knownWeight = component.weight * (best.length / counted);
  return { score: (total.score / total.weight) * knownWeight, weight: knownWeight };
}

/**
 * Where a subject is heading. Pending tests use the student's target marks where set, and otherwise
 * the pace of the tests already marked (or of the targets, before any test is marked).
 * Returns null when there are neither marks nor targets to go on.
 */
export function projectSubjectScore(
  components: AssessmentComponent[],
  targetMarks: Record<string, number> = {}
): ScoreProjection | null {
  const getEarned = (test: AssessmentComponent) => (isMarked(test) ? test.earnedMarks : undefined);
  const getTarget = (test: AssessmentComponent) => {
    const target = targetMarks[test.id];
    return target == null ? undefined : Math.min(Math.max(target, 0), test.maxMarks);
  };
  const tests = components.filter((component) => component.weight > 0).flatMap(listTests);
  const pending = tests.filter((test) => !isMarked(test));
  const hasMarks = pending.length < tests.length;
  const hasTargets = pending.some((test) => getTarget(test) !== undefined);
  if (!hasMarks && !hasTargets) return null;

  const known = sumScores(components.map((component) => sumKnown(component, hasMarks ? getEarned : getTarget)));
  const pace = known.weight > 0 ? known.score / known.weight : 0;
  const scoreTest = (test: AssessmentComponent) => {
    const marks = getEarned(test) ?? getTarget(test);
    return marks === undefined ? pace * test.weight : marksToScore(test, marks);
  };

  const pendingBasis: ScoreBasis = hasTargets ? 'targets' : 'pace';
  return {
    score: components.reduce((sum, component) => sum + scoreComponent(component, scoreTest), 0),
    basis: pending.length === 0 ? 'final' : pendingBasis,
    hasMarks,
  };
}

export function calculateSGPAImpact(
  subjectCredits: number, 
  totalSemesterCredits: number, 
  predictedGradePoints: number,
  maxGradePoints: number = 10
) {
  if (totalSemesterCredits === 0) return { predictedContribution: 0, lostPoints: 0, maxContribution: 0 };
  
  const maxContribution = (subjectCredits * maxGradePoints) / totalSemesterCredits;
  const predictedContribution = (subjectCredits * predictedGradePoints) / totalSemesterCredits;
  const lostPoints = maxContribution - predictedContribution;
  
  return {
    predictedContribution,
    lostPoints,
    maxContribution,
  };
}

// Helper for Legacy Data
export function convertLegacyToComponents(
  cieMarks: (number | undefined)[] = [], 
  aatMarks?: number, 
  labMarks?: (number | undefined)[], 
  settings?: GradingSettings,
  isLab: boolean = false
): AssessmentComponent[] {
  const components: AssessmentComponent[] = [];
  
  // Extract grading config (fallback to defaults if settings not provided)
  const cieCount = settings ? (isLab ? settings.labCieCount : settings.cieCount) : 3;
  const cieBestOf = settings ? (isLab ? settings.labCieBestOf : settings.cieBestOf) : 2;
  const cieMaxMarks = settings ? (isLab ? settings.labCieMaxMarks : settings.cieMaxMarks) : 20;
  const aatEnabled = settings ? (isLab ? settings.labAatEnabled : settings.aatEnabled) : true;
  const aatMaxMarks = settings ? (isLab ? settings.labAatMaxMarks : settings.aatMaxMarks) : 10;
  const seeMax = settings ? (isLab ? settings.labMaxExternalMarks : settings.maxExternalMarks) : 50;
  
  const finalCieMarks = Array(cieCount).fill(undefined).map((_, i) => cieMarks[i]);
  
  components.push({
    id: 'legacy-cie',
    name: `CIE (Best ${cieBestOf})`,
    type: 'grouped',
    maxMarks: cieMaxMarks * cieBestOf,
    weight: cieMaxMarks * cieBestOf,
    selectionRule: `best_${cieBestOf}`,
    children: finalCieMarks.map((mark, i) => ({
      id: `legacy-cie-${i}`,
      name: `CIE ${i + 1}`,
      type: 'standalone',
      maxMarks: cieMaxMarks,
      weight: cieMaxMarks, // Inside group, weight is proportional
      earnedMarks: mark ?? undefined,
    })),
  });

  if (aatEnabled) {
    components.push({
      id: 'legacy-aat',
      name: 'AAT / Assignment',
      type: 'standalone',
      maxMarks: aatMaxMarks,
      weight: aatMaxMarks,
      earnedMarks: aatMarks,
    });
  }

  if (isLab || (labMarks && labMarks.length > 0)) {
    const finalLabMarks = (labMarks && labMarks.length > 0) ? labMarks : [undefined];
    const labComponentMarks = settings ? settings.labComponentMarks : 25;
    components.push({
      id: 'legacy-lab',
      name: 'Lab Internal',
      type: 'standalone',
      maxMarks: labComponentMarks,
      weight: labComponentMarks,
      earnedMarks: finalLabMarks[0],
    });
  }

  // Add dummy uncompleted SEE
  components.push({
    id: 'legacy-see',
    name: 'Semester End Exam',
    type: 'standalone',
    maxMarks: seeMax,
    weight: seeMax,
  });

  return components;
}

/** A subject's assessment components, built from its older mark fields when it has none of its own. */
export function getSubjectComponents(subject: Subject, settings?: GradingSettings): AssessmentComponent[] {
  if (subject.components?.length) return subject.components;
  return convertLegacyToComponents(
    subject.cieMarks, subject.aatMarks, subject.labInternalMarks, settings, subject.type === 'lab'
  );
}

// Predefined Semester Templates (Abstracted generic models for Semester Wizard)
export const SEMESTER_TEMPLATES = [
  {
    id: 'template-eng-sem4',
    name: 'Engineering Semester (Type A)',
    totalCredits: 22,
    generateSubjects: (semesterId: string): Partial<Subject>[] => {
      const createTheoryA = (): AssessmentComponent[] => [
        {
          id: 'cie_group', name: 'CIE', type: 'grouped', maxMarks: 60, weight: 40, selectionRule: 'best_2',
          children: [
            { id: 'cie1', name: 'CIE 1', type: 'standalone', maxMarks: 50, weight: 20 },
            { id: 'cie2', name: 'CIE 2', type: 'standalone', maxMarks: 50, weight: 20 },
            { id: 'cie3', name: 'CIE 3', type: 'standalone', maxMarks: 50, weight: 20 },
          ]
        },
        { id: 'aat', name: 'AAT', type: 'standalone', maxMarks: 10, weight: 10 },
        { id: 'see', name: 'Final Exam', type: 'standalone', maxMarks: 100, weight: 50 },
      ];

      const createIntegrated = (): AssessmentComponent[] => [
        {
          id: 'cie_group', name: 'CIE', type: 'grouped', maxMarks: 30, weight: 20, selectionRule: 'best_2',
          children: [
            { id: 'cie1', name: 'CIE 1', type: 'standalone', maxMarks: 50, weight: 10 },
            { id: 'cie2', name: 'CIE 2', type: 'standalone', maxMarks: 50, weight: 10 },
            { id: 'cie3', name: 'CIE 3', type: 'standalone', maxMarks: 50, weight: 10 },
          ]
        },
        { id: 'aat', name: 'AAT', type: 'standalone', maxMarks: 5, weight: 5 },
        { id: 'lab', name: 'Lab Internal', type: 'standalone', maxMarks: 25, weight: 25 },
        { id: 'see', name: 'Final Exam', type: 'standalone', maxMarks: 100, weight: 50 },
      ];

      return [
        { name: 'Core Subject 1', code: 'CS1', credits: 4, type: 'theory', color: '#4F46E5', components: createIntegrated(), semesterId },
        { name: 'Core Subject 2', code: 'CS2', credits: 4, type: 'theory', color: '#10B981', components: createIntegrated(), semesterId },
        { name: 'Elective A', code: 'EA1', credits: 3, type: 'theory', color: '#F59E0B', components: createTheoryA(), semesterId },
        { name: 'Elective B', code: 'EB1', credits: 3, type: 'theory', color: '#EC4899', components: createTheoryA(), semesterId },
      ];
    }
  },
  {
    id: 'template-eng-sem1',
    name: 'Standard First Year (Type B)',
    totalCredits: 20,
    generateSubjects: (semesterId: string): Partial<Subject>[] => {
      const standardComps = (): AssessmentComponent[] => [
        { id: 'internal', name: 'Internal Marks', type: 'standalone', maxMarks: 50, weight: 50 },
        { id: 'see', name: 'External Exam', type: 'standalone', maxMarks: 100, weight: 50 },
      ];

      return [
        { name: 'Mathematics I', code: 'MATH1', credits: 4, type: 'theory', color: '#3B82F6', components: standardComps(), semesterId },
        { name: 'Physics I', code: 'PHY1', credits: 4, type: 'theory', color: '#EF4444', components: standardComps(), semesterId },
        { name: 'Computer Science Basics', code: 'CSB', credits: 4, type: 'theory', color: '#8B5CF6', components: standardComps(), semesterId },
      ];
    }
  }
];
