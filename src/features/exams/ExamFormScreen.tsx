import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DateTimeField, TextInput } from '@/components/form';
import { Button, EmptyState, Screen, showToast } from '@/components/ui';
import { ChipField } from '@/features/create/components/ChipField';
import { FormScreen } from '@/features/create/components/FormScreen';
import { SubjectField } from '@/features/create/components/SubjectField';
import { getOnlySubject } from '@/features/create/onlySubject';
import { useLeaveForm } from '@/features/create/hooks/useLeaveForm';
import { getTodayString } from '@/lib/dateUtils';
import { useActiveSubjects, useExamStore } from '@/stores';
import { spacing } from '@/theme';
import type { Exam, ID } from '@/types';
import { deleteExam } from './deleteExam';
import { toExamData, toExamDraft, validateExam, type ExamDraft } from './examForm';
import { EXAM_TYPES } from './examList';

const newDraft = (subjectId: ID): ExamDraft => ({ subjectId, type: 'midsem', date: getTodayString(), startTime: '', room: '', syllabus: '', notes: '' });

function saveExam(data: Omit<Exam, 'id'>, editing: Exam | undefined): void {
  const { addExam, updateExam, removeExam, loadExams } = useExamStore.getState();
  if (editing) {
    updateExam(editing.id, data);
    showToast('Exam saved', { label: 'Undo', onPress: () => loadExams(useExamStore.getState().exams.map((item) => (item.id === editing.id ? editing : item))) });
  } else {
    const { id } = addExam(data);
    showToast('Exam added', { label: 'Undo', onPress: () => removeExam(id) });
  }
}

/** Adds an exam, or edits the one with this id. */
export function ExamFormScreen({ id }: { id: ID | undefined }) {
  const router = useRouter();
  const subjects = useActiveSubjects();
  // Kept from when the form opened, so deleting it does not change the form while it closes.
  const [editing] = useState(() => useExamStore.getState().exams.find((exam) => exam.id === id));
  const [initial] = useState(() => (editing ? toExamDraft(editing) : newDraft(getOnlySubject(subjects))));
  const [draft, setDraft] = useState(initial);
  const [showErrors, setShowErrors] = useState(false);
  const { leave, isLeaving } = useLeaveForm(initial, draft);

  const problems = validateExam(draft);
  const errors = showErrors ? problems : {};
  const change = (changes: Partial<ExamDraft>) => setDraft((current) => ({ ...current, ...changes }));

  const save = () => {
    if (isLeaving) return;
    if (Object.keys(problems).length > 0) {
      setShowErrors(true);
      return;
    }
    saveExam(toExamData(draft), editing);
    leave();
  };

  if (id && !editing) {
    return (
      <Screen title="Edit exam">
        <EmptyState icon="ribbon-outline" title="This exam isn't here any more" message="It may have been deleted." action={{ label: 'See all exams', onPress: () => router.replace('/exams') }} />
      </Screen>
    );
  }

  return (
    <FormScreen
      title={editing ? 'Edit exam' : 'Add an exam'}
      submitLabel={editing ? 'Save exam' : 'Add exam'}
      onSubmit={save}
      problem={Object.values(errors)[0]}
      remove={
        editing && {
          label: 'Delete exam',
          onPress: () => {
            deleteExam(editing.id);
            leave();
          },
        }
      }
    >
      <SubjectField subjects={subjects} value={draft.subjectId} onChange={(subjectId) => change({ subjectId })} error={errors.subjectId} />
      <ChipField label="Type" options={EXAM_TYPES} value={draft.type} onChange={(type) => change({ type })} />
      <DateTimeField mode="date" label="Date" required value={draft.date} onChange={(date) => change({ date })} error={errors.date} />
      <View>
        <DateTimeField mode="time" label="Starts" value={draft.startTime} onChange={(startTime) => change({ startTime })} hint={draft.startTime ? undefined : 'Leave it empty until you know the time.'} />
        {draft.startTime ? <Button label="Remove the time" variant="quiet" size="sm" onPress={() => change({ startTime: '' })} style={styles.removeTime} /> : null}
      </View>
      <TextInput label="Room" placeholder="Hall A" value={draft.room} onChangeText={(room) => change({ room })} autoCapitalize="words" />
      <TextInput label="Syllabus" multiline placeholder="Units 1 to 3" value={draft.syllabus} onChangeText={(syllabus) => change({ syllabus })} />
      <TextInput label="Notes" multiline placeholder="Bring a calculator" value={draft.notes} onChangeText={(notes) => change({ notes })} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  /** Its label starts where the field does. */
  removeTime: { marginLeft: -spacing.lg },
});
