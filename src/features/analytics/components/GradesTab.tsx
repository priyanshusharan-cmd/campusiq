import { useRouter } from 'expo-router';
import React from 'react';
import { EmptyState, RowGroup, Section } from '@/components/ui';
import { ResultRowItem } from '@/features/academics/components/ResultRowItem';
import { getScorecardRows } from '@/lib/semesterResults';
import { countOf } from '@/features/subjects/subjectData';
import { useAcademicStore, useSettingsStore, useSubjectStore } from '@/stores';
import type { Analytics } from '../hooks/useAnalytics';
import { CardGrid } from './CardGrid';

/** The saved results of every semester, newest first. */
export function GradesTab({ analytics: { semesters } }: { analytics: Analytics }) {
  const router = useRouter();
  const scheme = useAcademicStore((s) => s.gradeScheme);
  const gradeEntries = useAcademicStore((s) => s.gradeEntries);
  const passingMarks = useSettingsStore((s) => s.passingMarks);
  const subjects = useSubjectStore((s) => s.subjects);
  const withResults = semesters.flatMap(({ number, semester, result }) => (semester && result ? [{ number, semester, result }] : [])).reverse();

  if (withResults.length === 0) {
    return (
      <EmptyState
        icon="school-outline"
        title="No semester results yet"
        message="Add the result of a semester and its grades show up here."
        action={{ label: 'Add a result', onPress: () => router.push('/gpa?tab=tracker') }}
      />
    );
  }
  return (
    <CardGrid>
      {withResults.map(({ number, semester, result }) => {
        const rows = getScorecardRows(semester, gradeEntries, subjects.filter(({ semesterId }) => semesterId === String(number))).filter(({ gradePoint }) => gradePoint !== '');
        return (
          <Section
            key={number}
            title={`Semester ${number}, SGPA ${result.sgpa.toFixed(2)}`}
            action={{ label: 'Open', onPress: () => router.push({ pathname: '/semester-sgpa', params: { semNumber: String(number) } }) }}
            footnote={rows.length === 0 ? `Only the total was saved, for ${countOf(result.credits, 'credit')}.` : undefined}
          >
            {rows.length > 0 ? (
              <RowGroup>
                {rows.map((row) => (
                  <ResultRowItem key={row.id} row={row} scheme={scheme} passingMarks={passingMarks} />
                ))}
              </RowGroup>
            ) : null}
          </Section>
        );
      })}
    </CardGrid>
  );
}
