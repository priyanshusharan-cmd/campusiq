import React from 'react';
import { StyleSheet, View } from 'react-native';
import { FieldFrame } from '@/components/form';
import { Chip } from '@/components/ui';
import { spacing } from '@/theme';

interface ChipFieldProps<Value extends string | number> {
  label: string;
  required?: boolean;
  options: readonly { value: Value; label: string }[];
  value: Value | undefined;
  onChange: (value: Value) => void;
  error?: string;
}

/** One choice out of five to eight short ones, all visible at once. */
export function ChipField<Value extends string | number>({ label, required, options, value, onChange, error }: ChipFieldProps<Value>) {
  return (
    <FieldFrame label={label} required={required} error={error}>
      <View role="group" accessibilityLabel={label} style={styles.chips}>
        {options.map((option) => (
          <Chip key={option.value} label={option.label} selected={option.value === value} onPress={() => onChange(option.value)} />
        ))}
      </View>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
