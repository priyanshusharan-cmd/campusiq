import { useRouter } from 'expo-router';
import React from 'react';
import { ListRow, RowGroup, Section } from '@/components/ui';
import { describeAssignment } from '@/features/assignments/assignmentList';
import { describeExam } from '@/features/exams/examList';
import { useCurrentMinute } from '@/stores';
import type { Assignment, Exam, Subject } from '@/types';
import { pickNearest } from '../comingUp';

interface ComingUpProps {
  assignments: readonly Assignment[];
  exams: readonly Exam[];
  subjects: readonly Subject[];
}

/** The nearest deadlines and exams together, soonest first. */
export function ComingUp({ assignments, exams, subjects }: ComingUpProps) {
  const router = useRouter();
  const now = useCurrentMinute();
  const { items, hiddenIn } = pickNearest(assignments, exams);
  const findSubject = (id: string) => subjects.find((subject) => subject.id === id);
  if (items.length === 0) return null;

  return (
    <Section title="Coming up" action={hiddenIn ? { label: 'See all', onPress: () => router.push(`/${hiddenIn}`) } : undefined}>
      <RowGroup>
        {items.map((item) => {
          const subject = findSubject(item.value.subjectId);
          if (!subject) return null;
          if (item.kind === 'exams') return <ListRow key={item.value.id} icon="ribbon-outline" title={subject.name} subtitle={describeExam(item.value)} onPress={() => router.push('/exams')} />;
          const { text, isUrgent } = describeAssignment({ assignment: item.value, subject }, now);
          return <ListRow key={item.value.id} icon="document-text-outline" title={item.value.title} subtitle={text} subtitleTone={isUrgent ? 'danger' : 'secondary'} onPress={() => router.push('/assignments')} />;
        })}
      </RowGroup>
    </Section>
  );
}
