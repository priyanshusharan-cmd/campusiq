import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { SegmentedControl } from '@/components/form';
import { Button, EmptyState, RowGroup, Screen, showToast } from '@/components/ui';
import { useActiveSubjects, useAssignmentStore, useCurrentMinute } from '@/stores';
import type { Assignment } from '@/types';
import { listAssignments, summarizePending, type AssignmentFilter } from './assignmentList';
import { AssignmentRow } from './components/AssignmentRow';

const FILTERS: readonly { value: AssignmentFilter; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
];

/** What is due, soonest first, and what is already done. */
export default function AssignmentsScreen() {
  const router = useRouter();
  const now = useCurrentMinute();
  const subjects = useActiveSubjects();
  const assignments = useAssignmentStore((s) => s.assignments);
  const toggleComplete = useAssignmentStore((s) => s.toggleComplete);
  const [filter, setFilter] = useState<AssignmentFilter>('pending');

  const pending = listAssignments(assignments, subjects, 'pending');
  const items = filter === 'pending' ? pending : listAssignments(assignments, subjects, 'completed');
  const add = () => router.push('/create-assignment');

  const toggle = ({ id, status }: Assignment) => {
    toggleComplete(id);
    showToast(status === 'completed' ? 'Moved back to pending' : 'Marked as done', { label: 'Undo', onPress: () => toggleComplete(id) });
  };

  const empty =
    filter === 'completed' ? (
      <EmptyState icon="checkmark-done-outline" title="Nothing completed yet" message="Tick an assignment in Pending and it moves here." />
    ) : (
      <EmptyState icon="document-text-outline" title="Nothing to hand in" message="Add an assignment and Home shows it until it is done." action={{ label: 'Add an assignment', onPress: add }} />
    );

  return (
    <Screen
      title="Assignments"
      subtitle={pending.length > 0 ? summarizePending(pending, now) : undefined}
      actions={assignments.length > 0 ? <Button label="Add" size="sm" onPress={add} accessibilityHint="Adds an assignment" /> : undefined}
    >
      <SegmentedControl accessibilityLabel="Which assignments to show" options={FILTERS} value={filter} onChange={setFilter} />
      {items.length === 0 ? (
        empty
      ) : (
        <RowGroup>
          {items.map(({ assignment, subject }) => (
            <AssignmentRow
              key={assignment.id}
              assignment={assignment}
              subject={subject}
              now={now}
              onToggle={() => toggle(assignment)}
              onOpen={() => router.push({ pathname: '/create-assignment', params: { id: assignment.id } })}
            />
          ))}
        </RowGroup>
      )}
    </Screen>
  );
}
