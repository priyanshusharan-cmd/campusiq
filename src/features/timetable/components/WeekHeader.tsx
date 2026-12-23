import { format, parseISO } from 'date-fns';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, statusLooks, Text } from '@/components/ui';
import { countClasses } from '@/features/classes/classList';
import { useTheme } from '@/theme';
import type { DaySchedule } from '../daySchedule';

interface WeekHeaderProps {
  day: DaySchedule;
  /** Has room for the word next to the icon of a holiday or exam day. */
  isRoomy: boolean;
  onPress: () => void;
}

/** The top of a day's column. Opens the day. */
export function WeekHeader({ day, isRoomy, onPress }: WeekHeaderProps) {
  const { colors } = useTheme();
  const { date, isToday, event, classes } = day;
  const parsed = parseISO(date);
  const look = event ? statusLooks[event] : undefined;
  const text = isToday ? colors.onPrimary : colors.textPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[format(parsed, 'EEEE d MMMM'), isToday ? 'today' : null, look?.label ?? countClasses(classes.length)].filter(Boolean).join(', ')}
      accessibilityHint="Opens this day"
      onPress={onPress}
      style={({ pressed }) => [styles.header, isToday ? { backgroundColor: colors.primary } : null, pressed ? styles.pressed : null]}
    >
      <Text variant="caption" color={text} maxFontSizeMultiplier={1.15}>
        {format(parsed, 'EEE')}
      </Text>
      <Text variant="h3" color={text} maxFontSizeMultiplier={1.15}>
        {format(parsed, 'd')}
      </Text>
      {look ? (
        <View style={styles.event}>
          <Icon name={look.icon} size={14} color={isToday ? text : colors.textSecondary} />
          {isRoomy ? (
            <Text variant="caption" color={isToday ? text : colors.textSecondary}>
              {look.label}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flex: 1, minWidth: 0, minHeight: 50, alignItems: 'center', paddingVertical: 5, borderRadius: 14, borderCurve: 'continuous' },
  event: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pressed: { opacity: 0.6 },
});
