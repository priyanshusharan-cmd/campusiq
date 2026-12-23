import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { toTimeText, type MinuteRange } from '@/lib/classTime';
import { formatTime } from '@/lib/dateUtils';
import { radius, useTheme } from '@/theme';
import { getGaps, splitIntoSlots, type DayWindow } from '../timelineLayout';

interface FreeSlotsProps {
  taken: readonly MinuteRange[];
  window: DayWindow;
  /** Points per minute. */
  scale: number;
  onPress: (slot: MinuteRange) => void;
  /** Hides the slots from keyboards and screen readers where a week of them would be too many to step through. */
  pointerOnly?: boolean;
}

/** The time between classes, as places to add one. */
export function FreeSlots({ taken, window, scale, onPress, pointerOnly = false }: FreeSlotsProps) {
  const { colors } = useTheme();
  return getGaps(taken, window)
    .flatMap(splitIntoSlots)
    .map((slot) => (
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
      />
    ));
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', left: 0, right: 0, borderRadius: radius.lg },
});
