import { format, parseISO } from 'date-fns';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, statusLooks, Text } from '@/components/ui';
import { countClasses } from '@/features/classes/classList';
import { useLayout } from '@/hooks/useLayout';
import { mix, radius, useTheme } from '@/theme';
import type { DaySchedule } from '../daySchedule';

interface DayPickerProps {
  days: readonly DaySchedule[];
  selected: string;
  onSelect: (date: string) => void;
  /** Opens the options of the selected day. */
  onOpen: () => void;
}

/** More dots than this go in two rows of four. Screen readers get the exact count. */
const ONE_ROW = 5;
const MAX_DOTS = 8;
/** A button narrower than this shows an icon instead of the word "Holiday". */
const ROOM_FOR_WORD = 48;

/** The days of the week as buttons, with a dot for every class. A second tap opens the day, which its arrow hints at. */
export function DayPicker({ days, selected, onSelect, onOpen }: DayPickerProps) {
  const { colors } = useTheme();
  const { width } = useLayout();
  const hasRoomForWord = width / days.length - 14 >= ROOM_FOR_WORD;

  return (
    <View role="radiogroup" accessibilityLabel="Day" style={styles.row}>
      {days.map(({ date, isToday, event, classes }) => {
        const day = parseISO(date);
        const isSelected = date === selected;
        const text = isSelected ? colors.onPrimary : colors.textPrimary;
        const quiet = isSelected ? colors.onPrimary : mix(colors.textTertiary, colors.bg, 0.2);
        return (
          <Pressable
            key={date}
            accessibilityRole="radio"
            aria-checked={isSelected}
            accessibilityLabel={[format(day, 'EEEE d MMMM'), isToday ? 'today' : null, event ? statusLooks[event].label : countClasses(classes.length)].filter(Boolean).join(', ')}
            accessibilityHint={isSelected ? 'Marks the whole day' : undefined}
            onPress={() => (isSelected ? onOpen() : onSelect(date))}
            style={({ pressed }) => [
              styles.day,
              { backgroundColor: isSelected ? colors.primary : colors.surface, borderColor: isToday && !isSelected ? colors.primary : 'transparent' },
              pressed ? styles.pressed : null,
            ]}
          >
            <View style={styles.weekday}>
              <Text variant="caption" color={text} maxFontSizeMultiplier={1.2}>
                {format(day, 'EEE')}
              </Text>
              {isSelected ? <Icon name="chevron-down" size={12} color={text} /> : null}
            </View>
            <Text variant="stat" color={text} maxFontSizeMultiplier={1.2}>
              {format(day, 'd')}
            </Text>
            <View style={[styles.marks, !event && classes.length > ONE_ROW ? styles.twoRows : null]}>
              {event && hasRoomForWord ? (
                <Text variant="caption" color={isSelected ? text : colors.textSecondary} maxFontSizeMultiplier={1} numberOfLines={1}>
                  {statusLooks[event].label}
                </Text>
              ) : event ? (
                <Icon name={statusLooks[event].icon} size={14} color={quiet} />
              ) : (
                classes.slice(0, MAX_DOTS).map(({ entry }) => <View key={entry.id} style={[styles.dot, { backgroundColor: quiet }]} />)
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, minWidth: 0, alignItems: 'center', gap: 1, paddingTop: 8, paddingBottom: 7, borderRadius: radius.lg, borderCurve: 'continuous', borderWidth: 1 },
  weekday: { flexDirection: 'row', alignItems: 'center', gap: 1 },
  marks: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', justifyContent: 'center', gap: 3, height: 16, maxWidth: 50 },
  twoRows: { maxWidth: 29 },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
  pressed: { opacity: 0.7 },
});
