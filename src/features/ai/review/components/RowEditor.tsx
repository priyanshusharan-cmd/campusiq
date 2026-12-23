import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Sheet } from '@/components/ui';
import { spacing } from '@/theme';
import { getChangeField, readValues, SECTION_FIELDS, toStoredValues, type Choice, type ReviewField, type ReviewRow, type SectionKey } from '../reviewFields';
import type { Review } from '../useReview';
import { FieldEditor } from './FieldEditor';

export interface OpenRow {
  section: SectionKey;
  index: number;
}

interface RowEditorProps {
  review: Review;
  row: OpenRow;
  title: string;
  /** Why the row needs a look. */
  problem?: string;
  /** After "Done" or leaving the row out. */
  onDone: () => void;
  onCancel: () => void;
}

function getFields(review: Review, { section, index }: OpenRow): readonly ReviewField[] {
  if (section !== 'changes') return SECTION_FIELDS[section];
  const change = review.draft.changes[index];
  const isKnown = change.target !== 'subject' || review.saved.subjects.some(({ id }) => id === change.id);
  return [...(isKnown ? [] : [{ key: 'id', label: 'Which subject?', kind: 'savedSubject' } as const]), ...(change.operation === 'delete' ? [] : [getChangeField(change)])];
}

function getSubjectChoices({ draft, saved, options }: Review): { byName: Choice[]; byId: Choice[] } {
  const semesterSubjects = saved.subjects.filter(({ semesterId }) => semesterId === String(options.semester));
  const names = new Set([...semesterSubjects, ...draft.subjects].map(({ name }) => name).filter(Boolean));
  return {
    byName: [...names].sort((a, b) => a.localeCompare(b)).map((name) => ({ value: name, label: name })),
    byId: semesterSubjects.map(({ id, name }) => ({ value: id, label: name })),
  };
}

/** Changes one row of the proposal. Nothing is applied until "Done", so closing the sheet undoes the edit. */
export function RowEditor({ review, row, title, problem, onDone, onCancel }: RowEditorProps) {
  const { section, index } = row;
  const fields = getFields(review, row);
  const subjects = getSubjectChoices(review);
  const [values, setValues] = useState(() => readValues(review.draft[section][index], fields));

  const finish = () => {
    const stored: Partial<ReviewRow> = toStoredValues(values);
    // Choosing the subject by hand settles where a lab belongs.
    const wasMatched = section === 'classes' && values.subject !== review.draft.classes[index].subject;
    review.editRow(section, index, wasMatched ? { ...stored, sourceLabel: '', mappedFrom: '', mappingConfirmed: true } : stored);
    onDone();
  };

  return (
    <Sheet
      visible
      onClose={onCancel}
      title={title}
      message={problem}
      footer={
        <>
          <Button label="Done" block onPress={finish} />
          <Button
            label="Don't include this"
            variant="quiet"
            block
            onPress={() => {
              review.removeRow(section, index);
              onDone();
            }}
          />
        </>
      }
    >
      <View style={styles.fields}>
        {fields.map((field) => (
          <FieldEditor key={field.key} field={field} value={values[field.key]} onChange={(value) => setValues((current) => ({ ...current, [field.key]: value }))} subjects={subjects.byName} savedSubjects={subjects.byId} />
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.lg },
});
