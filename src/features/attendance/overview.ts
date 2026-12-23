import { getWeather } from '@/lib/forecast';
import type { OverallAttendance } from '@/lib/subjectAttendance';
import type { SubjectAttendance } from '@/types';

/** Below target first, then the fewest misses left, then subjects without classes. */
const WEATHER_RANK = { rain: 0, cloudy: 1, clear: 1, unknown: 2 } as const;

export function sortByUrgency(attendance: readonly SubjectAttendance[]): SubjectAttendance[] {
  const gap = ({ percentage, target }: SubjectAttendance) => percentage - target;
  return [...attendance].sort((a, b) => {
    const [rankA, rankB] = [a, b].map((item) => WEATHER_RANK[getWeather(item)]);
    // Two unlimited subjects would subtract to NaN, so equal counts are compared first.
    if (rankA !== rankB) return rankA - rankB;
    if (rankA === WEATHER_RANK.cloudy && a.canMiss !== b.canMiss) return a.canMiss - b.canMiss;
    return gap(a) - gap(b) || a.subjectName.localeCompare(b.subjectName);
  });
}

export interface Answer {
  title: string;
  detail: string;
}

/** For a sentence about a target. A percentage that reads the same as the target is "right on" it, never "above". */
export function comparePercent(percentage: number, target: number): 'above' | 'below' | 'right on' {
  if (percentage < target) return 'below';
  return Math.round(percentage) === target ? 'right on' : 'above';
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The two lines beside the overall percentage. */
export function describeOverall({ present, total, percentage, target }: Pick<OverallAttendance, 'present' | 'total' | 'percentage' | 'target'>): Answer {
  if (total === 0) return { title: 'No classes counted yet', detail: 'It starts after your first class' };
  return {
    title: `${capitalise(comparePercent(percentage, target))} your ${target}% target`,
    detail: `${present} of ${total} ${total === 1 ? 'class' : 'classes'} attended`,
  };
}
