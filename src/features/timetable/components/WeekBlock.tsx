import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '@/components/ui';
import { formatShortTimeRange, formatTimeRange } from '@/lib/classTime';
import { useLayout } from '@/hooks/useLayout';
import { ensureReadable, mix, useTheme } from '@/theme';
import { describeClassState, type ScheduledClass } from '../daySchedule';

interface WeekBlockProps {
  item: ScheduledClass;
  /** Stands for the subject where its name does not fit. */
  shortLabel: string;
  isToday: boolean;
  height: number;
  /** Has room for the full name, time and room. */
  isRoomy: boolean;
  onPress: () => void;
}

const ROOM_FOR_DETAILS = 56;
/** Below this app width a day is too narrow for the usual text size. */
const ROOM_FOR_SMALL = 360;

/** One class in the week, tinted by its subject and small enough to fit a week on a phone. */
export function WeekBlock({ item, shortLabel, isToday, height, isRoomy, onPress }: WeekBlockProps) {
  const { colors, isDark } = useTheme();
  const { isWide, width } = useLayout();
  const { entry, status } = item;
  const isOff = status === 'cancelled' || status === 'holiday';
  const background = isOff ? (isWide ? colors.surfaceMuted : colors.surface) : mix(colors.surface, entry.subjectColor, isDark ? 0.3 : 0.16);
  const text = isOff ? colors.textSecondary : ensureReadable(mix(entry.subjectColor, colors.textPrimary, 0.3), background, colors.textPrimary);
  const isTiny = width < ROOM_FOR_SMALL;
  const showsDetails = isRoomy && height >= ROOM_FOR_DETAILS;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[entry.subjectName, formatTimeRange(entry), entry.room, describeClassState(item, isToday)].filter(Boolean).join(', ')}
      accessibilityHint="Mark attendance, edit or delete"
      onPress={onPress}
      style={({ pressed }) => [styles.block, isTiny ? styles.tiny : null, { height, backgroundColor: background }, pressed ? styles.pressed : null]}
    >
      <Text variant={isRoomy ? 'smallSemiBold' : 'captionBold'} color={text} numberOfLines={showsDetails ? 2 : 1} maxFontSizeMultiplier={1.15} style={isOff ? styles.off : null}>
        {isRoomy ? entry.subjectName : shortLabel}
      </Text>
      {showsDetails ? (
        <Text variant="caption" color={text} numberOfLines={1}>
          {[formatShortTimeRange(entry), entry.room].filter(Boolean).join(', ')}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  block: { borderRadius: 13, borderCurve: 'continuous', paddingLeft: 6, paddingRight: 1, paddingVertical: 6, overflow: 'hidden' },
  tiny: { paddingLeft: 5, paddingRight: 0 },
  off: { textDecorationLine: 'line-through' },
  pressed: { opacity: 0.7 },
});
