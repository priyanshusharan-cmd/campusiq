import React, { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { EmptyState } from '@/components/ui/EmptyState';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { radius, spacing, useTheme } from '@/theme';
import { FieldFrame, fieldStyles, type FieldFrameProps } from './FieldFrame';

export interface SelectOption<Value extends string> {
  value: Value;
  label: string;
  description?: string;
  leading?: React.ReactNode;
}

interface SelectProps<Value extends string> extends Omit<FieldFrameProps, 'children'> {
  placeholder: string;
  value: Value | '' | undefined;
  options: readonly SelectOption<Value>[];
  onChange: (value: Value) => void;
  /** Shown when there is nothing to choose from. */
  empty?: { title: string; message: string; action?: { label: string; onPress: () => void } };
}

/** Opens its options in a sheet. For two to four short options use SegmentedControl instead. */
export function Select<Value extends string>({ placeholder, value, options, onChange, empty, ...frame }: SelectProps<Value>) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <FieldFrame {...frame}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${frame.label}, ${selected?.label ?? placeholder}`}
        accessibilityHint="Opens a list of choices"
        accessibilityState={{ expanded: open }}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
        style={({ pressed }) => [fieldStyles.box, { backgroundColor: pressed ? colors.surfacePressed : colors.surface, borderColor: frame.error ? colors.danger : colors.border }]}
      >
        {selected?.leading}
        <Text style={styles.value} tone={selected ? 'primary' : 'tertiary'} numberOfLines={1}>
          {selected?.label ?? placeholder}
        </Text>
        <Icon name="chevron-down" size={20} />
      </Pressable>

      <Sheet visible={open} onClose={() => setOpen(false)} title={frame.label}>
        {options.length === 0 && empty ? (
          <EmptyState
            icon="list-outline"
            title={empty.title}
            message={empty.message}
            action={
              empty.action && {
                label: empty.action.label,
                onPress: () => {
                  setOpen(false);
                  empty.action?.onPress();
                },
              }
            }
          />
        ) : null}
        <View role="radiogroup" accessibilityLabel={frame.label} style={styles.options}>
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                onPress={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                style={({ pressed }) => [styles.option, { backgroundColor: isSelected ? colors.primarySoft : pressed ? colors.surfacePressed : 'transparent' }]}
              >
                {option.leading}
                <View style={styles.value}>
                  <Text variant="bodyMedium" color={isSelected ? colors.onPrimarySoft : undefined}>
                    {option.label}
                  </Text>
                  {option.description ? (
                    <Text variant="small" tone="secondary">
                      {option.description}
                    </Text>
                  ) : null}
                </View>
                {isSelected ? <Icon name="checkmark" size={22} color={colors.onPrimarySoft} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  value: { flex: 1, minWidth: 0 },
  options: { gap: 2, marginHorizontal: -spacing.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.lg },
});
