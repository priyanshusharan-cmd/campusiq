import { useRouter } from 'expo-router';
import { useState } from 'react';
import { showToast } from '@/components/ui';
import { useLeaveForm } from '@/features/create/hooks/useLeaveForm';
import { useSubjectStore } from '@/stores';
import { deleteSubject } from '../deleteSubject';
import { newDraft, pickColor, toDraft, toSubjectData, validateSubject, type SubjectDraft } from '../subjectForm';

interface SubjectFormOptions {
  /** Undefined for a new subject. */
  id: string | undefined;
  /** Where a new subject goes. */
  semester: number;
}

export function useSubjectForm({ id, semester }: SubjectFormOptions) {
  const router = useRouter();
  // Kept from when the form opened, so deleting the subject does not change the form while it closes.
  const [editing] = useState(() => useSubjectStore.getState().subjects.find((subject) => subject.id === id));
  const semesterId = editing?.semesterId ?? String(semester);
  const [others] = useState(() => useSubjectStore.getState().subjects.filter((subject) => subject.semesterId === semesterId && subject.id !== id));
  const [initial] = useState(() => (editing ? toDraft(editing) : newDraft(pickColor(others.map((subject) => subject.color)))));
  const [draft, setDraft] = useState(initial);
  const [showErrors, setShowErrors] = useState(false);
  const { leave, isLeaving } = useLeaveForm(initial, draft);

  const problems = validateSubject(draft, { others: others.reduce((total, subject) => total + subject.credits, 0), before: editing?.credits ?? 0 });

  const save = () => {
    if (isLeaving) return;
    if (Object.keys(problems).length > 0) {
      setShowErrors(true);
      return;
    }
    const { addSubject, updateSubject } = useSubjectStore.getState();
    const data = toSubjectData(draft);
    if (editing) {
      updateSubject(editing.id, data);
      showToast('Subject saved');
    } else {
      const subject = addSubject({ ...data, semesterId });
      showToast(`${subject.name} added`, { label: 'Add its classes', onPress: () => router.push({ pathname: '/create-class', params: { subjectId: subject.id } }) });
    }
    leave();
  };

  return {
    editing,
    draft,
    change: (changes: Partial<SubjectDraft>) => setDraft((current) => ({ ...current, ...changes })),
    errors: showErrors ? problems : {},
    save,
    remove: editing && (() => deleteSubject(editing, leave)),
  };
}
