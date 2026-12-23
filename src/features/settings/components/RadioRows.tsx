import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text } from '@/components/ui';
import { spacing, useTheme } from '@/theme';

export interface RadioOption<Value extends string> {
  value: Value;
  label: string;
  /** One line. */
  description?: string;
  leading?: React.ReactNode;
}

interface RadioRowsProps<Value extends string> {
  label: string;
  options: readonly RadioOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}

/** One choice from a list, separated by hairlines. Goes inside a card or a sheet, which bring the side padding. */
export function RadioRows<Value extends string>({ label, options, value, onChange }: RadioRowsProps<Value>) {
  const { colors } = useTheme();
  return (
    <View role="radiogroup" accessibilityLabel={label}>
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityHint={option.description}
            aria-checked={selected}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [styles.row, index > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider } : null, pressed ? styles.pressed : null]}
          >
            {option.leading}
            <View style={styles.text}>
              <Text variant="bodySemiBold">{option.label}</Text>
              {option.description ? (
                <Text variant="small" tone="secondary">
                  {option.description}
                </Text>
              ) : null}
            </View>
            {selected ? <Icon name="checkmark" size={22} color={colors.primary} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56, paddingVertical: 9 },
  text: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.6 },
});
