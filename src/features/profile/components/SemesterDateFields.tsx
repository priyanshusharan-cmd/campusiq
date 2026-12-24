import React from 'react';
import { StyleSheet, View } from 'react-native';
import { DateTimeField } from '@/components/form';
import { useLayout } from '@/hooks/useLayout';
import { spacing } from '@/theme';
import type { SemesterDates } from '../profileForm';

interface SemesterDateFieldsProps {
  values: SemesterDates;
  errors: Partial<Record<keyof SemesterDates, string>>;
  onChange: (changes: Partial<SemesterDates>) => void;
}

/** Two date fields need this much room next to each other. */
const SIDE_BY_SIDE = 360;

export function SemesterDateFields({ values, errors, onChange }: SemesterDateFieldsProps) {
  const { width } = useLayout();
  return (
    <View style={width >= SIDE_BY_SIDE ? styles.row : styles.column}>
      <View style={styles.field}>
        <DateTimeField mode="date" isNarrow label="Classes start" required value={values.semesterStartDate} onChange={(semesterStartDate) => onChange({ semesterStartDate })} error={errors.semesterStartDate} />
      </View>
      <View style={styles.field}>
        <DateTimeField
          mode="date" isNarrow
          label="Classes end"
          required
          value={values.semesterEndDate}
          onChange={(semesterEndDate) => onChange({ semesterEndDate })}
          min={values.semesterStartDate || undefined}
          error={errors.semesterEndDate}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  column: { gap: spacing.xl },
  field: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minWidth: 0 },
});
