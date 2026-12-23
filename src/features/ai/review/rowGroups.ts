import { DAY_NAMES } from '@/types';
import type { AcademicActionDraft } from '../services/actionDraft';
import type { SectionKey } from './reviewFields';
import { REVIEW_SECTIONS } from './reviewSections';

interface RowGroupInfo {
  title: string;
  section: SectionKey;
  rows: readonly number[];
}

/** Weekly classes by day, because that is how a timetable is read next to its photo. */
function groupClasses({ classes }: AcademicActionDraft): RowGroupInfo[] {
  const titles = [...DAY_NAMES, 'On one date', 'No day yet'];
  const oneDate = DAY_NAMES.length;
  const groups = titles.map((title) => ({ title, section: 'classes' as const, rows: [] as number[] }));
  classes.forEach(({ date, day }, index) => groups[date ? oneDate : (day ?? oneDate + 1)]?.rows.push(index));
  for (const { rows } of groups) rows.sort((a, b) => classes[a].start.localeCompare(classes[b].start));
  return groups.filter(({ rows }) => rows.length > 0);
}

/** All rows under the titles they are shown with. */
export function groupRows(draft: AcademicActionDraft): RowGroupInfo[] {
  return REVIEW_SECTIONS.flatMap(({ key, title }): RowGroupInfo[] => {
    if (draft[key].length === 0) return [];
    if (key === 'classes') return groupClasses(draft);
    return [{ title, section: key, rows: draft[key].map((_row, index) => index) }];
  });
}
