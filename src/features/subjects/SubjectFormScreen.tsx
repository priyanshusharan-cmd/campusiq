import { useRouter } from 'expo-router';
import React from 'react';
import { ColorPicker, FieldFrame, IconPicker, SegmentedControl, TextInput, type SegmentOption } from '@/components/form';
import { SubjectTile } from '@/components/subject';
import { EmptyState, Screen, Stepper } from '@/components/ui';
import { FormScreen } from '@/features/create/components/FormScreen';
import type { SubjectType } from '@/types';
import { SubjectPreview } from './components/SubjectPreview';
import { useSubjectForm } from './hooks/useSubjectForm';
import { MAX_SUBJECT_CREDITS } from './subjectForm';

const TYPES: readonly SegmentOption<SubjectType>[] = [
  { value: 'theory', label: 'Theory' },
  { value: 'lab', label: 'With lab' },
  { value: 'elective', label: 'Elective' },
];

interface SubjectFormScreenProps {
  /** Undefined for a new subject. */
  id: string | undefined;
  semester: number;
}

/** Adds a subject, or edits the one with this id. */
export function SubjectFormScreen({ id, semester }: SubjectFormScreenProps) {
  const router = useRouter();
  const { editing, draft, change, errors, save, remove } = useSubjectForm({ id, semester });

  if (id && !editing) {
    return (
      <Screen title="Edit subject">
        <EmptyState icon="book-outline" title="This subject isn't here any more" message="It may have been deleted." action={{ label: 'See your subjects', onPress: () => router.replace('/academics/subjects') }} />
      </Screen>
    );
  }

  return (
    <FormScreen
      title={editing ? 'Edit subject' : 'Add a subject'}
      subtitle={`Semester ${editing?.semesterId ?? semester}`}
      submitLabel={editing ? 'Save subject' : 'Add subject'}
      onSubmit={save}
      problem={Object.values(errors)[0]}
      remove={remove && { label: 'Delete subject', onPress: remove }}
    >
      <SubjectPreview draft={draft} />
      <TextInput label="Name" required placeholder="Computer Networks" autoCapitalize="words" value={draft.name} onChangeText={(name) => change({ name })} error={errors.name} />
      <TextInput label="Code" placeholder="23CS5PCCON" autoCapitalize="characters" autoCorrect={false} value={draft.code} onChangeText={(code) => change({ code })} />
      <FieldFrame label="Credits" hint="Use 0 for a course that does not count towards your SGPA." error={errors.credits}>
        <Stepper label="credits" value={draft.credits} onChange={(credits) => change({ credits })} min={0} max={Math.max(MAX_SUBJECT_CREDITS, draft.credits)} />
      </FieldFrame>
      <SegmentedControl label="Type" options={TYPES} value={draft.type} onChange={(type) => change({ type })} />
      <TextInput label="Teacher" placeholder="Dr Meera Rao" autoCapitalize="words" value={draft.faculty} onChangeText={(faculty) => change({ faculty })} />
      <TextInput label="Description" multiline placeholder="Textbook, class group or anything to remember" value={draft.description} onChangeText={(description) => change({ description })} />
      <ColorPicker value={draft.color} onChange={(color) => change({ color })} />
      <IconPicker value={draft.icon} onChange={(icon) => change({ icon })} selectedColor={draft.color} preview={<SubjectTile name={draft.name} code={draft.code} color={draft.color} icon={draft.icon} size={32} />} />
    </FormScreen>
  );
}
