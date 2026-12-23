import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { FieldFrame } from '@/components/form';
import { Text } from '@/components/ui';
import { MIN_TOUCH, radius, spacing, useTheme } from '@/theme';
import { DAY_NAMES, DAY_SHORT_NAMES, type DayOfWeek } from '@/types';

interface WeekdayFieldProps {
  value: DayOfWeek | undefined;
  onChange: (day: DayOfWeek) => void;
  error?: string;
}

const DAYS: readonly DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];

/** Monday to Sunday in one row, one tap each. */
export function WeekdayField({ value, onChange, error }: WeekdayFieldProps) {
  const { colors } = useTheme();
  return (
    <FieldFrame label="Day" required error={error}>
      <View role="radiogroup" accessibilityLabel="Day" style={styles.row}>
        {DAYS.map((day) => {
          const isSelected = day === value;
          return (
            <Pressable
              key={day}
              accessibilityRole="radio"
              accessibilityLabel={DAY_NAMES[day]}
              accessibilityState={{ checked: isSelected }}
              onPress={() => onChange(day)}
              style={({ pressed }) => [
                styles.day,
                { backgroundColor: isSelected ? colors.primary : colors.surface, borderColor: isSelected ? colors.primary : error ? colors.danger : colors.border },
                pressed ? styles.pressed : null,
              ]}
            >
              <Text variant="smallSemiBold" color={isSelected ? colors.onPrimary : colors.textPrimary} maxFontSizeMultiplier={1.2}>
                {DAY_SHORT_NAMES[day]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs },
  day: { flex: 1, minWidth: 0, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderRadius: radius.md, borderCurve: 'continuous' },
  pressed: { opacity: 0.7 },
});
