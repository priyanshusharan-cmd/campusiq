import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Meter, Text } from '@/components/ui';
import { spacing, useTheme } from '@/theme';

interface SubjectBarProps {
  name: string;
  value: string;
  /** One line under the name. */
  note?: string;
  /** Below target. */
  isProblem: boolean;
  percentage: number;
  target: number;
  onPress: () => void;
}

/** One horizontal bar with its name, number and target line. */
export function SubjectBar({ name, value, note, isProblem, percentage, target, onPress }: SubjectBarProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, value === '–' ? 'no classes yet' : value, note, `target ${target}%`].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? { backgroundColor: colors.surfacePressed } : null]}
    >
      <View style={styles.top}>
        <View style={styles.names}>
          <Text variant="bodySemiBold">{name}</Text>
          {note ? (
            <Text variant="small" tone={isProblem ? 'danger' : 'secondary'}>
              {note}
            </Text>
          ) : null}
        </View>
        <Text variant="stat" tabular>
          {value}
        </Text>
      </View>
      <Meter value={percentage} target={target} accessibilityLabel={`${name} attendance`} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: 13 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  names: { flex: 1, minWidth: 0 },
});
