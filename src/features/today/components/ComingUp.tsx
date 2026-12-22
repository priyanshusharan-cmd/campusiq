import { useRouter } from 'expo-router';
import React from 'react';
import { ListRow, RowGroup, Section } from '@/components/ui';
import { formatDate, formatTime, getDueUrgency } from '@/lib/dateUtils';
import { getExamTypeLabel, type Assignment, type Exam, type Subject } from '@/types';

interface ComingUpProps {
  assignments: readonly Assignment[];
  exams: readonly Exam[];
  subjects: readonly Subject[];
}

const MAX_ITEMS = 3;

/** The nearest deadlines and exams together, soonest first. */
export function ComingUp({ assignments, exams, subjects }: ComingUpProps) {
  const router = useRouter();
  const subjectName = (id: string) => subjects.find((subject) => subject.id === id)?.name ?? '';
  const items = [
    ...assignments.map((item) => ({
      key: item.id,
      date: item.dueDate,
      icon: 'document-text-outline' as const,
      title: item.title,
      subtitle: subjectName(item.subjectId),
      value: formatDate(item.dueDate),
      urgent: getDueUrgency(item.dueDate) === 'danger',
      onPress: () => router.push('/assignments'),
    })),
    ...exams.map((item) => ({
      key: item.id,
      date: item.date,
      icon: 'ribbon-outline' as const,
      title: `${subjectName(item.subjectId)} ${getExamTypeLabel(item.type).toLowerCase()}`.trim(),
      subtitle: [item.startTime ? formatTime(item.startTime) : null, item.room].filter(Boolean).join(', '),
      value: formatDate(item.date),
      urgent: false,
      onPress: () => router.push('/exams'),
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  if (items.length === 0) return null;

  return (
    <Section title="Coming up">
      <RowGroup>
        {items.slice(0, MAX_ITEMS).map(({ key, date: _date, urgent, ...row }) => (
          <ListRow key={key} {...row} subtitleTone={urgent ? 'danger' : 'secondary'} />
        ))}
      </RowGroup>
    </Section>
  );
}
