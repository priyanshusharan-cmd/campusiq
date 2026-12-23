import React from 'react';
import { RowGroup, Section } from '@/components/ui';
import { useAcademicStore, useSettingsStore } from '@/stores';
import type { SemesterOutlook } from '../hooks/useSemesterOutlook';
import { getScorecardRows } from '@/lib/semesterResults';
import { ResultRowItem } from './ResultRowItem';

/** The results of a finished semester. They can only be changed in its scorecard. */
export function SemesterResults({ outlook: { semester, subjects } }: { outlook: SemesterOutlook }) {
  const gradeEntries = useAcademicStore((s) => s.gradeEntries);
  const scheme = useAcademicStore((s) => s.gradeScheme);
  const passingMarks = useSettingsStore((s) => s.passingMarks);
  const rows = getScorecardRows(semester, gradeEntries, subjects);

  if (rows.length === 0) return <Section footnote="Only the total was saved. Press Edit results to add them by subject.">{null}</Section>;
  return (
    <RowGroup>
      {rows.map((row) => (
        <ResultRowItem key={row.id} row={row} scheme={scheme} passingMarks={passingMarks} />
      ))}
    </RowGroup>
  );
}
