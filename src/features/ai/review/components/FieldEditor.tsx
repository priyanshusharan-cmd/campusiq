import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ColorPicker, DateTimeField, IconPicker, NumberField, SegmentedControl, Select, TextInput } from '@/components/form';
import { Button } from '@/components/ui';
import { ChipField } from '@/features/create/components/ChipField';
import { subjectColors } from '@/theme';
import type { Choice, ReviewField } from '../reviewFields';

interface FieldEditorProps {
  field: ReviewField;
  value: string;
  onChange: (value: string) => void;
  /** Subjects by name: saved ones and those in the proposal. */
  subjects: readonly Choice[];
  /** Saved subjects by id. */
  savedSubjects: readonly Choice[];
}

/** Choices with short labels fit in one row. */
const SEGMENTS = 3;

/** A value the assistant wrote that matches no choice stays visible until it is replaced. */
const withCurrent = (options: readonly Choice[], value: string) => (value === '' || options.some((option) => option.value === value) ? options : [{ value, label: value }, ...options]);

const NO_SUBJECTS = { title: 'No subjects yet', message: 'Close this and add the missing subject first.' };

/** The right control for one value of a proposed change. */
export function FieldEditor({ field, value, onChange, subjects, savedSubjects }: FieldEditorProps) {
  const { label } = field;
  switch (field.kind) {
    case 'text':
      return <TextInput label={label} value={value} onChangeText={onChange} autoCorrect={false} />;
    case 'longText':
      return <TextInput label={label} value={value} onChangeText={onChange} multiline />;
    case 'number':
      return (
        <NumberField
          label={label}
          value={value === '' ? undefined : Number(value)}
          onChange={(next) => onChange(next === undefined ? '' : String(next))}
          min={field.min}
          max={field.max}
          decimals={field.decimals}
        />
      );
    case 'date':
    case 'time':
      return (
        <View>
          <DateTimeField mode={field.kind} label={label} value={value} onChange={onChange} />
          {field.optional && value ? <Button label="Clear" variant="quiet" size="sm" onPress={() => onChange('')} style={styles.clear} /> : null}
        </View>
      );
    case 'subject':
      return <Select label={label} placeholder="Choose a subject" value={value} onChange={onChange} options={withCurrent(field.all ? [{ value: '', label: field.all }, ...subjects] : subjects, value)} empty={NO_SUBJECTS} />;
    case 'savedSubject':
      return <Select label={label} placeholder="Choose a subject" value={value} onChange={onChange} options={savedSubjects} empty={NO_SUBJECTS} />;
    case 'choice':
      return field.choices.length > SEGMENTS ? (
        <ChipField label={label} options={field.choices} value={value} onChange={onChange} />
      ) : (
        <SegmentedControl label={label} options={field.choices} value={value} onChange={onChange} />
      );
    case 'color':
      return <ColorPicker label={label} value={value} onChange={onChange} />;
    case 'icon':
      return <IconPicker label={label} value={value} onChange={onChange} selectedColor={subjectColors[0]} />;
  }
}

const styles = StyleSheet.create({
  clear: { alignSelf: 'flex-end', marginRight: -16 },
});
