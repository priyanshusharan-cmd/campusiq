import NativeSlider from '@react-native-community/slider';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme';
import { triggerHaptic } from '@/utils/haptics';

interface SliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** How the value reads, such as `(v) => `${v}%``. */
  format?: (value: number) => string;
}

/** Drag for speed, minus and plus for precision. */
export function Slider({ label, value, onChange, min, max, step = 1, format = String }: SliderProps) {
  const { colors } = useTheme();
  const nudge = (direction: 1 | -1) => {
    triggerHaptic('selection');
    onChange(Math.max(min, Math.min(max, value + direction * step)));
  };

  return (
    <View style={styles.box}>
      <View style={styles.header}>
        <Text variant="bodyMedium" style={styles.label}>
          {label}
        </Text>
        <Text variant="stat" tabular>
          {format(value)}
        </Text>
      </View>
      <View style={styles.controls}>
        <IconButton icon="remove" label={`Lower ${label}`} variant="filled" onPress={() => nudge(-1)} disabled={value <= min} />
        <NativeSlider
          style={styles.slider}
          minimumValue={min}
          maximumValue={max}
          step={step}
          value={value}
          onValueChange={onChange}
          minimumTrackTintColor={colors.primary}
          maximumTrackTintColor={colors.track}
          thumbTintColor={colors.primary}
          accessibilityLabel={label}
          accessibilityValue={{ min, max, now: value, text: format(value) }}
        />
        <IconButton icon="add" label={`Raise ${label}`} variant="filled" onPress={() => nudge(1)} disabled={value >= max} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 6 },
  header: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  label: { flex: 1 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  slider: { flex: 1, height: 44 },
});
