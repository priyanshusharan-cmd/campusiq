import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme';
import { triggerHaptic } from '@/utils/haptics';
import { FieldFrame } from './FieldFrame';

export interface SegmentOption<Value extends string> {
  value: Value;
  label: string;
}

interface SegmentedControlProps<Value extends string> {
  options: readonly SegmentOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  /** Visible label for forms. View switchers pass `accessibilityLabel` instead. */
  label?: string;
  accessibilityLabel?: string;
  /** Help shown below a labelled control. */
  hint?: string;
}

/** Two to four short, exclusive choices that are all visible at once. */
export function SegmentedControl<Value extends string>({ options, value, onChange, label, accessibilityLabel, hint }: SegmentedControlProps<Value>) {
  const { colors } = useTheme();
  const control = (
    <View role="radiogroup" accessibilityLabel={label ?? accessibilityLabel} style={[styles.track, { backgroundColor: colors.track }]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            aria-checked={selected}
            onPress={() => {
              if (selected) return;
              triggerHaptic('selection');
              onChange(option.value);
            }}
            style={({ pressed }) => [styles.segment, selected ? { backgroundColor: colors.raised } : null, pressed && !selected ? styles.pressed : null]}
          >
            <Text variant={selected ? 'smallSemiBold' : 'smallMedium'} tone={selected ? 'primary' : 'secondary'} align="center" numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
  return label ? <FieldFrame label={label} hint={hint}>{control}</FieldFrame> : control;
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: 999, padding: 3, gap: 2 },
  segment: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 999, paddingHorizontal: 10 },
  pressed: { opacity: 0.6 },
});
