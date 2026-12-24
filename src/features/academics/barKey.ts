import type { SubjectNeeds } from './subjectNeeds';

/** A part of a subject's bar: the yellow, the circle, the blue and the grey. */
export type BarPart = 'expected' | 'marker' | 'gain' | 'lost';

export interface BarKeyItem {
  part: BarPart;
  label: string;
}

/** What each colour on the bars stands for, in the order they appear. Leaves out what no bar shows. */
export function getBarKey(needs: readonly Pick<SubjectNeeds, 'expected' | 'open' | 'possible'>[]): BarKeyItem[] {
  const hasGain = needs.some(({ open }) => open > 0);
  const items: (BarKeyItem | false)[] = [
    needs.some(({ expected }) => expected !== null && expected.percent > 0) && { part: 'expected', label: hasGain ? 'Expected Marks' : 'Your Marks' },
    needs.some(({ expected }) => expected !== null) && { part: 'marker', label: hasGain ? 'Heading For' : 'Your Total' },
    hasGain && { part: 'gain', label: 'Still to Gain' },
    // Rounded, because a sliver of grey is too small to see.
    needs.some(({ possible }) => Math.round(possible) < 100) && { part: 'lost', label: 'Marks Lost' },
  ];
  return items.filter((item) => item !== false);
}
