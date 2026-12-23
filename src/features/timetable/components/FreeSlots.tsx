import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '@/components/ui';
import { toTimeText, type MinuteRange } from '@/features/classes/classTime';
import { formatTime } from '@/lib/dateUtils';
import { radius, spacing, useTheme } from '@/theme';
import { getGaps, nameGap, splitIntoSlots, type DayWindow } from '../timelineLayout';

interface FreeSlotsProps {
  taken: readonly MinuteRange[];
  window: DayWindow;
  /** Points per minute. */
  scale: number;
  onPress: (slot: MinuteRange) => void;
  /** Names the gaps between classes, except the one that holds the current time. */
  labels?: { now: number | null };
  /** Hides the slots from keyboards and screen readers where a week of them would be too many to step through. */
  pointerOnly?: boolean;
}

/** The time between classes, as places to add one. */
export function FreeSlots({ taken, window, scale, onPress, labels, pointerOnly = false }: FreeSlotsProps) {
  const { colors } = useTheme();
  return getGaps(taken, window).flatMap((gap) => {
    const isBetweenClasses = gap.start > window.start && gap.end < window.end;
    const isNow = typeof labels?.now === 'number' && labels.now >= gap.start && labels.now < gap.end;
    const label = labels && isBetweenClasses && !isNow ? nameGap(gap) : null;
    return splitIntoSlots(gap).map((slot, index) => (
      <Pressable
        key={slot.start}
        accessibilityRole="button"
        accessibilityLabel={`Free at ${formatTime(toTimeText(slot.start))}, add a class`}
        focusable={!pointerOnly}
        aria-hidden={pointerOnly}
        onPress={() => onPress(slot)}
        style={({ pressed }) => [
          styles.slot,
          { top: (slot.start - window.start) * scale, height: (slot.end - slot.start) * scale, backgroundColor: pressed ? colors.surfacePressed : 'transparent' },
        ]}
      >
        {label && index === 0 ? (
          <Text variant="small" tone="secondary" numberOfLines={1}>
            {label}
          </Text>
        ) : null}
      </Pressable>
    ));
  });
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', left: 0, right: 0, borderRadius: radius.lg, justifyContent: 'center', paddingHorizontal: spacing.lg },
});
