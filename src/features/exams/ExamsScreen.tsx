import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { SegmentedControl } from '@/components/form';
import { Button, EmptyState, RowGroup, Screen } from '@/components/ui';
import { useActiveSubjects, useCurrentMinute, useExamStore } from '@/stores';
import { ExamRow } from './components/ExamRow';
import { describeNextExam, listExams, type ExamFilter } from './examList';

const FILTERS: readonly { value: ExamFilter; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
];

/** Exams still to come, soonest first, and the ones already written. */
export default function ExamsScreen() {
  const router = useRouter();
  const now = useCurrentMinute();
  const subjects = useActiveSubjects();
  const exams = useExamStore((s) => s.exams);
  const [filter, setFilter] = useState<ExamFilter>('upcoming');

  const upcoming = listExams(exams, subjects, 'upcoming', now);
  const items = filter === 'upcoming' ? upcoming : listExams(exams, subjects, 'past', now);
  const add = () => router.push('/create-exam');

  const empty =
    filter === 'past' ? (
      <EmptyState icon="ribbon-outline" title="No past exams" message="Exams move here the day after they take place." />
    ) : (
      <EmptyState icon="ribbon-outline" title="No exams coming up" message="Add a mid semester, quiz or viva to count down to it." action={{ label: 'Add an exam', onPress: add }} />
    );

  return (
    <Screen title="Exams" subtitle={describeNextExam(upcoming, now)} actions={exams.length > 0 ? <Button label="Add" size="sm" onPress={add} accessibilityHint="Adds an exam" /> : undefined}>
      <SegmentedControl accessibilityLabel="Which exams to show" options={FILTERS} value={filter} onChange={setFilter} />
      {items.length === 0 ? (
        empty
      ) : (
        <RowGroup>
          {items.map(({ exam, subject }) => (
            <ExamRow key={exam.id} exam={exam} subject={subject} now={now} onPress={() => router.push({ pathname: '/create-exam', params: { id: exam.id } })} />
          ))}
        </RowGroup>
      )}
    </Screen>
  );
}
