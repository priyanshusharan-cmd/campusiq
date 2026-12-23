import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { DateTimeField, SegmentedControl, TextInput } from '@/components/form';
import { EmptyState, Screen, showToast } from '@/components/ui';
import { FormScreen } from '@/features/create/components/FormScreen';
import { SubjectField } from '@/features/create/components/SubjectField';
import { getOnlySubject } from '@/features/create/onlySubject';
import { useLeaveForm } from '@/features/create/hooks/useLeaveForm';
import { getTodayString } from '@/lib/dateUtils';
import { useActiveSubjects, useAssignmentStore } from '@/stores';
import type { Assignment, ID, Priority } from '@/types';
import { toAssignmentData, toAssignmentDraft, validateAssignment, type AssignmentDraft } from './assignmentForm';
import { PRIORITY_LABELS } from './assignmentList';
import { deleteAssignment } from './deleteAssignment';

const PRIORITY_ORDER: readonly Priority[] = ['low', 'medium', 'high'];
const PRIORITIES = PRIORITY_ORDER.map((value) => ({ value, label: PRIORITY_LABELS[value] }));

const newDraft = (subjectId: ID): AssignmentDraft => ({ title: '', subjectId, dueDate: getTodayString(), priority: 'medium', notes: '' });

function saveAssignment(data: ReturnType<typeof toAssignmentData>, editing: Assignment | undefined): void {
  const { addAssignment, updateAssignment, removeAssignment, loadAssignments } = useAssignmentStore.getState();
  if (editing) {
    updateAssignment(editing.id, data);
    showToast('Assignment saved', { label: 'Undo', onPress: () => loadAssignments(useAssignmentStore.getState().assignments.map((item) => (item.id === editing.id ? editing : item))) });
  } else {
    const { id } = addAssignment(data);
    showToast('Assignment added', { label: 'Undo', onPress: () => removeAssignment(id) });
  }
}

/** Adds an assignment, or edits the one with this id. */
export function AssignmentFormScreen({ id }: { id: ID | undefined }) {
  const router = useRouter();
  const subjects = useActiveSubjects();
  // Kept from when the form opened, so deleting it does not change the form while it closes.
  const [editing] = useState(() => useAssignmentStore.getState().assignments.find((assignment) => assignment.id === id));
  const [initial] = useState(() => (editing ? toAssignmentDraft(editing) : newDraft(getOnlySubject(subjects))));
  const [draft, setDraft] = useState(initial);
  const [showErrors, setShowErrors] = useState(false);
  const { leave, isLeaving } = useLeaveForm(initial, draft);

  const problems = validateAssignment(draft);
  const errors = showErrors ? problems : {};
  const change = (changes: Partial<AssignmentDraft>) => setDraft((current) => ({ ...current, ...changes }));

  const save = () => {
    if (isLeaving) return;
    if (Object.keys(problems).length > 0) {
      setShowErrors(true);
      return;
    }
    saveAssignment(toAssignmentData(draft), editing);
    leave();
  };

  if (id && !editing) {
    return (
      <Screen title="Edit assignment">
        <EmptyState icon="document-text-outline" title="This assignment isn't here any more" message="It may have been deleted." action={{ label: 'See all assignments', onPress: () => router.replace('/assignments') }} />
      </Screen>
    );
  }

  return (
    <FormScreen
      title={editing ? 'Edit assignment' : 'Add an assignment'}
      submitLabel={editing ? 'Save assignment' : 'Add assignment'}
      onSubmit={save}
      problem={Object.values(errors)[0]}
      remove={
        editing && {
          label: 'Delete assignment',
          onPress: () => {
            deleteAssignment(editing.id);
            leave();
          },
        }
      }
    >
      <TextInput label="Title" required placeholder="Physics lab report" value={draft.title} onChangeText={(title) => change({ title })} error={errors.title} />
      <SubjectField subjects={subjects} value={draft.subjectId} onChange={(subjectId) => change({ subjectId })} error={errors.subjectId} />
      <DateTimeField mode="date" label="Due date" required value={draft.dueDate} onChange={(dueDate) => change({ dueDate })} error={errors.dueDate} />
      <SegmentedControl label="Priority" options={PRIORITIES} value={draft.priority} onChange={(priority) => change({ priority })} />
      <TextInput label="Notes" multiline placeholder="What to hand in, and where" value={draft.notes} onChangeText={(notes) => change({ notes })} />
    </FormScreen>
  );
}
