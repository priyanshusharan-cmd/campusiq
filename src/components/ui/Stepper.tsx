import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';
import { triggerHaptic } from '@/utils/haptics';
import { IconButton } from './IconButton';
import { Text } from './Text';

interface StepperProps {
  /** What is being counted, such as "classes to miss". */
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** How the value reads, such as `(v) => v.toFixed(1)`. */
  format?: (value: number) => string;
}

export function Stepper({ label, value, onChange, min = 0, max = Number.MAX_SAFE_INTEGER, step = 1, format = String }: StepperProps) {
  const { colors } = useTheme();
  const change = (direction: 1 | -1) => {
    // Steps such as 0.1 pick up floating-point noise, so round to the step's own precision.
    const precision = (String(step).split('.')[1] ?? '').length;
    const next = Number((value + direction * step).toFixed(precision));
    triggerHaptic('selection');
    onChange(Math.max(min, Math.min(max, next)));
  };

  return (
    <View style={[styles.stepper, { backgroundColor: colors.surfaceMuted }]} accessibilityLabel={`${label}: ${format(value)}`}>
      <IconButton icon="remove" label={`Fewer ${label}`} onPress={() => change(-1)} disabled={value <= min} style={{ backgroundColor: colors.surface }} />
      <Text variant="stat" tabular align="center" style={styles.value} accessibilityLiveRegion="polite">
        {format(value)}
      </Text>
      <IconButton icon="add" label={`More ${label}`} onPress={() => change(1)} disabled={value >= max} style={{ backgroundColor: colors.surface }} />
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, padding: 3, borderRadius: 999 },
  value: { minWidth: 48 },
});
