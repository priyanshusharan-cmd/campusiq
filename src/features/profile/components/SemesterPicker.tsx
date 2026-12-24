import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { FieldFrame } from '@/components/form';
import { Text } from '@/components/ui';
import { MIN_TOUCH, radius, spacing, useTheme } from '@/theme';

/** Five-year courses have ten. A higher saved number stays selectable. */
const USUAL_SEMESTERS = 10;
const PER_ROW = 5;

interface SemesterPickerProps {
  value: number | undefined;
  onChange: (semester: number) => void;
  error?: string;
}

/** One tap instead of a keyboard. */
export function SemesterPicker({ value, onChange, error }: SemesterPickerProps) {
  const { colors } = useTheme();
  const count = Math.max(USUAL_SEMESTERS, value ?? 0);
  const semesters = Array.from({ length: count }, (_, index) => index + 1);
  const rows = Array.from({ length: Math.ceil(count / PER_ROW) }, (_, row) => semesters.slice(row * PER_ROW, (row + 1) * PER_ROW));

  return (
    <FieldFrame label="Which Semester Are You In?" required error={error}>
      <View role="radiogroup" accessibilityLabel="Semester" style={styles.rows}>
        {rows.map((row) => (
          <View key={row[0]} style={styles.row}>
            {row.map((semester) => {
              const selected = semester === value;
              return (
                <Pressable
                  key={semester}
                  accessibilityRole="radio"
                  accessibilityLabel={`Semester ${semester}`}
                  aria-checked={selected}
                  onPress={() => onChange(semester)}
                  style={({ pressed }) => [styles.option, { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : error ? colors.danger : colors.border }, pressed ? styles.pressed : null]}
                >
                  <Text variant="bodySemiBold" tabular color={selected ? colors.onPrimary : colors.textPrimary}>
                    {semester}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  rows: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  option: { flex: 1, minHeight: MIN_TOUCH, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', borderRadius: radius.lg, borderCurve: 'continuous' },
  pressed: { opacity: 0.7 },
});
