import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ColorPicker, DateTimeField, SegmentedControl, TextInput } from '@/components/form';
import { Button, EmptyState, Screen, Text } from '@/components/ui';
import { FormScreen } from '@/components/form/FormScreen';
import { SubjectField } from '@/features/create/components/SubjectField';
import type { RouteParams } from '@/lib/routeParams';
import { useProfileStore } from '@/stores';
import { spacing } from '@/theme';
import type { ClassType } from '@/types';
import type { CountsFrom } from './classChange';
import type { Repeat } from './classForm';
import { wantsLabSubjects, type ClassRoute } from './classRoute';
import { WeekdayField } from './components/WeekdayField';
import { useClassForm } from './hooks/useClassForm';

const REPEATS: readonly { value: Repeat; label: string }[] = [
  { value: 'weekly', label: 'Weekly class' },
  { value: 'once', label: 'Extra class' },
];

const COUNTS_FROM: readonly { value: CountsFrom; label: string; hint: string }[] = [
  { value: 'today', label: 'Today', hint: 'Your attendance so far stays as it is.' },
  { value: 'semesterStart', label: 'Semester start', hint: 'Past weeks count as attended until you mark the ones you missed.' },
];

const TYPES: readonly { value: ClassType; label: string }[] = [
  { value: 'lecture', label: 'Lecture' },
  { value: 'lab', label: 'Lab' },
];

interface ClassFormScreenProps {
  route: ClassRoute;
  params: RouteParams;
}

/** Adds or edits a class: weekly or one-off, lecture or lab. */
export function ClassFormScreen({ route, params }: ClassFormScreenProps) {
  const router = useRouter();
  const semesterStart = useProfileStore((s) => s.profile?.semesterStartDate);
  const semesterEnd = useProfileStore((s) => s.profile?.semesterEndDate);
  const { mode, draft, errors, asksCountsFrom, outsideCollegeHours, subject, subjects, change, changeSubject, changeStart, save, saveAndAddAnother, cancelClash, remove } = useClassForm(params, route);
  const isEditing = mode === 'edit';
  const isLab = draft.type === 'lab';
  const choices = wantsLabSubjects(params) ? subjects.filter(({ type }) => type === 'lab') : subjects;

  if (mode === 'missing') {
    return (
      <Screen title="Edit class">
        <EmptyState icon="calendar-outline" title="This class isn't in your timetable" message="It may have been deleted or replaced by an import." action={{ label: 'Open timetable', onPress: () => router.replace('/schedule') }} />
      </Screen>
    );
  }
  if (subjects.length === 0) {
    return (
      <Screen title="Add a class">
        <EmptyState icon="book-outline" title="Add a subject first" message="Every class belongs to a subject. Once it's there, you can add its classes." action={{ label: 'Add a subject', onPress: () => router.push('/create-subject') }} />
      </Screen>
    );
  }

  return (
    <FormScreen
      title={isEditing ? 'Edit class' : 'Add a class'}
      subtitle={isEditing ? (draft.repeat === 'weekly' ? 'Repeats every week' : 'Extra class, only once') : undefined}
      submitLabel={isEditing ? 'Save class' : 'Add class'}
      onSubmit={save}
      another={isEditing ? undefined : { label: 'Save and add another', onPress: saveAndAddAnother }}
      problem={Object.values(errors)[0]}
      remove={isEditing ? { label: 'Delete class', onPress: remove } : undefined}
    >
      {isEditing ? null : <SegmentedControl accessibilityLabel="How often it takes place" options={REPEATS} value={draft.repeat} onChange={(repeat) => change({ repeat })} />}
      <SubjectField subjects={choices.length > 0 ? choices : subjects} value={draft.subjectId} onChange={changeSubject} error={errors.subjectId} />
      {draft.repeat === 'weekly' ? (
        <WeekdayField value={draft.day} onChange={(day) => change({ day })} error={errors.day} />
      ) : (
        <DateTimeField mode="date" label="Date" required value={draft.date} onChange={(date) => change({ date })} min={semesterStart} max={semesterEnd} error={errors.date} />
      )}
      <View style={styles.times}>
        <View style={styles.time}>
          <DateTimeField mode="time" label="Starts" required value={draft.startTime} onChange={changeStart} error={errors.startTime} />
        </View>
        <View style={styles.time}>
          <DateTimeField mode="time" label="Ends" required value={draft.endTime} onChange={(endTime) => change({ endTime })} error={errors.endTime} />
        </View>
      </View>
      {errors.overlap ? (
        <Text variant="small" tone="danger" style={styles.overlap}>
          {errors.overlap}
        </Text>
      ) : null}
      {cancelClash ? <Button label={`Cancel ${cancelClash.name} that day`} variant="secondary" size="sm" onPress={cancelClash.onPress} /> : null}
      {outsideCollegeHours ? <Button label="Change college timings" variant="secondary" size="sm" onPress={() => router.push('/college-timings')} /> : null}
      {asksCountsFrom ? (
        <SegmentedControl label="Counts from" options={COUNTS_FROM} value={draft.countsFrom} onChange={(countsFrom) => change({ countsFrom })} hint={COUNTS_FROM.find(({ value }) => value === draft.countsFrom)?.hint} />
      ) : null}
      <SegmentedControl label="Type" options={TYPES} value={draft.type} onChange={(type) => change({ type })} />
      <TextInput
        label={isLab ? 'Lab and batch' : 'Room'}
        placeholder={isLab ? 'Enter lab and batch' : 'Enter room number'}
        value={draft.room}
        onChangeText={(room) => change({ room })}
        autoCapitalize="words"
      />
      {subject ? (
        <>
          <TextInput label="Teacher" placeholder="Enter teacher name" hint={`Saved for all ${subject.name} classes.`} value={draft.faculty} onChangeText={(faculty) => change({ faculty })} autoCapitalize="words" />
          <ColorPicker label="Colour in the timetable" value={draft.color || subject.color} onChange={(color) => change({ color })} />
        </>
      ) : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  times: { flexDirection: 'row', gap: spacing.md },
  time: { flex: 1, minWidth: 0 },
  /** Belongs to the times above it. */
  overlap: { marginTop: -spacing.md },
});
