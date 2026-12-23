import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActionMenu, RowGroup, Section, showToast } from '@/components/ui';
import { countOf } from '@/features/subjects/subjectData';
import { useAcademicStore } from '@/stores';
import type { GradeEntry, Semester } from '@/types';
import { confirmAction } from '@/utils/confirm';
import type { SemesterSummary } from '@/lib/semesterResults';
import { SemesterRow } from './SemesterRow';

function restoreSemester(semester: Semester, entries: GradeEntry[]) {
  const { semesters, gradeEntries, loadSemesters, loadGradeEntries } = useAcademicStore.getState();
  // The current semester gets an empty record again as soon as its own is gone.
  loadSemesters([...semesters.filter(({ number }) => number !== semester.number), semester]);
  loadGradeEntries([...gradeEntries, ...entries]);
}

async function deleteSemester({ number, semester, result }: SemesterSummary) {
  if (!semester) return;
  const { gradeEntries, removeSemester } = useAcademicStore.getState();
  const entries = gradeEntries.filter((entry) => entry.semesterId === semester.id);
  const rows = Math.max(semester.sgpaSubjects?.length ?? 0, entries.length);
  const lost = [result ? `its SGPA of ${result.sgpa.toFixed(2)}` : null, rows > 0 ? `${countOf(rows, 'subject result')}` : null].filter(Boolean).join(' and ');
  const confirmed = await confirmAction({
    title: `Delete the semester ${number} result?`,
    message: `This deletes ${lost} and changes your CGPA. Your subjects, classes and attendance stay.`,
    confirmLabel: 'Delete result',
    destructive: true,
  });
  if (!confirmed) return;
  removeSemester(semester.id);
  showToast(`Semester ${number} result deleted`, { label: 'Undo', onPress: () => restoreSemester(semester, entries) });
}

/** Every semester with its SGPA. Each opens its scorecard. */
export function SemesterList({ semesters }: { semesters: readonly SemesterSummary[] }) {
  const router = useRouter();
  const [managing, setManaging] = useState<SemesterSummary | null>(null);
  const open = (number: number) => router.push({ pathname: '/semester-sgpa', params: { semNumber: String(number) } });

  return (
    <Section title="Semesters">
      <RowGroup>
        {semesters.map((summary) => (
          <SemesterRow
            key={summary.number}
            summary={summary}
            onOpen={() => open(summary.number)}
            onOpenMenu={summary.result ? () => setManaging(summary) : undefined}
          />
        ))}
      </RowGroup>
      <ActionMenu
        visible={managing !== null}
        onClose={() => setManaging(null)}
        title={managing ? `Semester ${managing.number}` : ''}
        actions={
          managing
            ? [
                { label: 'Open scorecard', icon: 'create-outline', onPress: () => open(managing.number) },
                { label: 'Delete result', icon: 'trash-outline', destructive: true, onPress: () => void deleteSemester(managing) },
              ]
            : []
        }
      />
    </Section>
  );
}
