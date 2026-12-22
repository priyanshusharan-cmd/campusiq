import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from 'date-fns';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { spacing, useTheme } from '@/theme';
import { statusLooks, type DayMark } from './attendanceStatus';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { Text } from './Text';

interface MonthCalendarProps {
  /** Status for a date such as "2026-12-22", or undefined when nothing happened. */
  getStatus: (date: string) => DayMark | undefined;
  onPressDay: (date: string) => void;
  /** 0 is Monday and 1 is Sunday, as saved in settings. */
  weekStartsOn: 0 | 1;
  initialMonth?: Date;
  /** Statuses explained under the calendar. */
  legend: readonly DayMark[];
}

export function MonthCalendar({ getStatus, onPressDay, weekStartsOn, initialMonth, legend }: MonthCalendarProps) {
  const { colors } = useTheme();
  const [month, setMonth] = useState(() => startOfMonth(initialMonth ?? new Date()));
  const today = format(new Date(), 'yyyy-MM-dd');
  const days = useMemo(() => {
    const options = { weekStartsOn: weekStartsOn === 1 ? 0 : 1 } as const;
    return eachDayOfInterval({ start: startOfWeek(month, options), end: endOfWeek(endOfMonth(month), options) });
  }, [month, weekStartsOn]);

  return (
    <View style={styles.calendar}>
      <View style={styles.header}>
        <IconButton icon="chevron-back" label="Previous month" onPress={() => setMonth((current) => addMonths(current, -1))} />
        <Text variant="h3" accessibilityLiveRegion="polite">
          {format(month, 'MMMM yyyy')}
        </Text>
        <IconButton icon="chevron-forward" label="Next month" onPress={() => setMonth((current) => addMonths(current, 1))} />
      </View>

      <View style={styles.grid} aria-hidden>
        {days.slice(0, 7).map((day) => (
          <View key={day.getDay()} style={styles.cell}>
            <Text variant="caption" tone="secondary">
              {format(day, 'EEEEE')}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {days.map((day) => {
          const date = format(day, 'yyyy-MM-dd');
          if (!isSameMonth(day, month)) return <View key={date} style={styles.cell} />;
          const status = getStatus(date);
          const look = status ? statusLooks[status] : undefined;
          const isToday = date === today;
          return (
            <View key={date} style={styles.cell}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={[format(day, 'EEEE d MMMM'), isToday ? 'today' : null, look?.label].filter(Boolean).join(', ')}
                onPress={() => onPressDay(date)}
                style={({ pressed }) => [
                  styles.day,
                  { backgroundColor: look ? colors[look.background] : pressed ? colors.surfaceMuted : 'transparent', borderColor: isToday ? colors.primary : 'transparent', opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Text variant={isToday || look ? 'smallSemiBold' : 'small'} tabular color={look ? colors[look.color] : undefined} maxFontSizeMultiplier={1.2}>
                  {format(day, 'd')}
                </Text>
                {look ? <Icon name={look.icon} size={11} color={colors[look.color]} /> : null}
              </Pressable>
            </View>
          );
        })}
      </View>

      <View style={styles.legend}>
        {legend.map((status) => {
          const look = statusLooks[status];
          return (
            <View key={status} style={styles.legendItem}>
              <View style={[styles.legendMark, { backgroundColor: colors[look.background] }]}>
                <Icon name={look.icon} size={12} color={colors[look.color]} />
              </View>
              <Text variant="small" tone="secondary">
                {look.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: { gap: spacing.xs },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', justifyContent: 'center', paddingVertical: 2 },
  day: { width: '100%', maxWidth: 46, height: 46, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg, rowGap: 6, paddingTop: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendMark: { width: 20, height: 20, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
});
