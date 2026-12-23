import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { EmptyState, Screen } from '@/components/ui';
import { useProfileStore } from '@/stores';
import { ScorecardEditor } from './components/ScorecardEditor';

const LAST_SEMESTER = 20;

/** Links without a number mean the current semester. Null when the number makes no sense. */
function readSemester(value: string | string[] | undefined, current: number): number | null {
  if (value === undefined) return current;
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= LAST_SEMESTER ? number : null;
}

export default function ScorecardScreen() {
  const router = useRouter();
  const { semNumber } = useLocalSearchParams();
  const current = useProfileStore((s) => s.profile?.currentSemester) || 1;
  const number = readSemester(semNumber, current);

  if (number === null) {
    return (
      <Screen title="Scorecard">
        <EmptyState
          icon="school-outline"
          title="There is no such semester"
          message="Pick one of your semesters on the Grades screen."
          action={{ label: 'Open Grades', onPress: () => router.navigate('/gpa?tab=tracker') }}
        />
      </Screen>
    );
  }
  return <ScorecardEditor key={number} number={number} />;
}
