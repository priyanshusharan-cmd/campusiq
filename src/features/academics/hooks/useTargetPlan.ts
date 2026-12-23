import { useMemo, useState } from 'react';
import { getTargetLimit, planSemester, suggestTarget, type PlanStyle, type SemesterPlan } from '../semesterPlan';
import type { SemesterOutlook } from './useSemesterOutlook';

export interface TargetPlan {
  target: number;
  setTarget: (target: number) => void;
  style: PlanStyle;
  setStyle: (style: PlanStyle) => void;
  /** The highest target that can be chosen. */
  limit: number;
  /** The target the student picked, when it is no longer possible. */
  lostTarget: number | null;
  plan: SemesterPlan;
}

/** The SGPA the student is aiming for and what it takes. Keep it above the tabs, so switching does not reset it. */
export function useTargetPlan({ needs, projection }: Pick<SemesterOutlook, 'needs' | 'projection'>): TargetPlan {
  const [chosen, setTarget] = useState<number | null>(null);
  const [style, setStyle] = useState<PlanStyle>('even');
  const best = projection.best ?? 0;
  const limit = getTargetLimit(best);
  const target = Math.min(chosen ?? suggestTarget(projection.value, best), limit);
  const plan = useMemo(() => planSemester(needs, target, style), [needs, style, target]);

  return { target, setTarget, style, setStyle, limit, lostTarget: chosen !== null && chosen > limit ? chosen : null, plan };
}
