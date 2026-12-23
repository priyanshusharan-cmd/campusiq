import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, statusLooks, Text } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { radius, spacing, useTheme } from '@/theme';
import type { AttendanceStatus } from '@/types';

export interface StatusChoice {
  status: AttendanceStatus;
  label: string;
}

interface StatusChoicesProps {
  choices: readonly StatusChoice[];
  current?: AttendanceStatus;
  onSelect: (status: AttendanceStatus) => void;
}

/** Below this app width, "Cancelled" needs smaller letters to fit a quarter of the row. */
const ROOM_FOR_SMALL = 350;

/** What happened in a class, one tap each. */
export function StatusChoices({ choices, current, onSelect }: StatusChoicesProps) {
  const { colors } = useTheme();
  const { width } = useLayout();
  return (
    <View role="radiogroup" accessibilityLabel="Attendance" style={styles.row}>
      {choices.map(({ status, label }) => {
        const look = statusLooks[status];
        const isSelected = status === current;
        return (
          <Pressable
            key={status}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: isSelected }}
            onPress={() => onSelect(status)}
            style={({ pressed }) => [styles.choice, { backgroundColor: isSelected ? colors[look.background] : colors.surfaceMuted, borderColor: isSelected ? colors[look.color] : 'transparent' }, pressed ? styles.pressed : null]}
          >
            <Icon name={look.icon} size={24} color={colors[look.color]} />
            <Text variant={width < ROOM_FOR_SMALL ? 'captionBold' : 'smallSemiBold'} align="center" numberOfLines={1} maxFontSizeMultiplier={1.15}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  choice: { flex: 1, minWidth: 0, minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: radius.lg, borderCurve: 'continuous', borderWidth: 1.5, paddingHorizontal: 2 },
  pressed: { opacity: 0.6 },
});
