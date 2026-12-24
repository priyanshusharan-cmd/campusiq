import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from 'date-fns';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { spacing, useTheme } from '@/theme';
import { type DayMark, getDayDisc, legendLabels, statusLooks } from './attendanceStatus';
import { IconButton } from './IconButton';
import { Text } from './Text';
import { TodayLink } from './TodayLink';

interface MonthCalendarProps {
  /** Status for a date such as "2026-12-22", or undefined when nothing happened. */
  getStatus: (date: string) => DayMark | undefined;
  onPressDay: (date: string) => void;
  /** 0 is Monday and 1 is Sunday, as saved in settings. */
  weekStartsOn: 0 | 1;
  initialMonth?: Date;
  /** Statuses explained below the days, so that marking one never moves the others. */
  legend: readonly DayMark[];
}

const DAYS_IN_WEEK = 7;

export function MonthCalendar({ getStatus, onPressDay, weekStartsOn, initialMonth, legend }: MonthCalendarProps) {
  const { colors } = useTheme();
  const now = new Date();
  const [month, setMonth] = useState(() => startOfMonth(initialMonth ?? now));
  const today = format(now, 'yyyy-MM-dd');
  // One row for each week. Cells that wrap by width would drop the seventh day to the next line on phones, where widths are rounded.
  const weeks = useMemo(() => {
    const options = { weekStartsOn: weekStartsOn === 1 ? 0 : 1 } as const;
    const days = eachDayOfInterval({ start: startOfWeek(month, options), end: endOfWeek(endOfMonth(month), options) });
    return Array.from({ length: days.length / DAYS_IN_WEEK }, (_, week) => days.slice(week * DAYS_IN_WEEK, (week + 1) * DAYS_IN_WEEK));
  }, [month, weekStartsOn]);

  return (
    <View>
      <View style={styles.header}>
        <Text variant="h3" accessibilityLiveRegion="polite" style={styles.month}>
          {format(month, 'MMMM yyyy')}
        </Text>
        {isSameMonth(month, now) ? null : <TodayLink onPress={() => setMonth(startOfMonth(now))} />}
        <IconButton icon="chevron-back" label="Previous Month" color={colors.textSecondary} onPress={() => setMonth((current) => addMonths(current, -1))} />
        <IconButton icon="chevron-forward" label="Next Month" color={colors.textSecondary} onPress={() => setMonth((current) => addMonths(current, 1))} style={styles.next} />
      </View>
      <View style={styles.week} aria-hidden>
        {weeks[0].map((day) => (
          <Text key={day.getDay()} variant="smallSemiBold" tone="secondary" align="center" style={styles.cell}>
            {format(day, 'EEEEE')}
          </Text>
        ))}
      </View>

      {weeks.map((week) => (
        <View key={week[0].getTime()} style={styles.week}>
          {week.map((day) => {
            const date = format(day, 'yyyy-MM-dd');
            if (!isSameMonth(day, month)) return <View key={date} style={styles.cell} />;
            return <Day key={date} day={day} status={getStatus(date)} isToday={date === today} onPress={() => onPressDay(date)} />;
          })}
        </View>
      ))}
      <Legend statuses={legend} />
    </View>
  );
}

function Day({ day, status, isToday, onPress }: { day: Date; status?: DayMark; isToday: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const disc = status ? getDayDisc(status, colors) : undefined;
  const plainColor = isToday ? colors.primary : colors.textSecondary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[format(day, 'EEEE d MMMM'), isToday ? 'today' : null, status ? statusLooks[status].label : null].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.cell, styles.day, pressed ? styles.pressed : null]}
    >
      <View style={[styles.disc, { backgroundColor: disc?.fill, borderColor: disc?.ring ?? 'transparent' }]}>
        <Text variant={disc || isToday ? 'smallSemiBold' : 'small'} tabular color={disc?.text ?? plainColor} maxFontSizeMultiplier={1.2} style={disc?.strike ? styles.strike : null}>
          {format(day, 'd')}
        </Text>
      </View>
    </Pressable>
  );
}

function Legend({ statuses }: { statuses: readonly DayMark[] }) {
  const { colors } = useTheme();
  return (
    <View style={styles.legend}>
      {statuses.map((status) => {
        const { fill, ring } = getDayDisc(status, colors);
        return (
          <View key={status} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: fill, borderColor: ring ?? 'transparent' }]} />
            <Text variant="small" tone="secondary">
              {legendLabels[status]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  month: { flex: 1 },
  /** The arrow, not its touch area, ends where the text below it does. */
  next: { marginRight: -spacing.md },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, paddingTop: spacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 28 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  week: { flexDirection: 'row' },
  cell: { flex: 1 },
  day: { alignItems: 'center', paddingVertical: 3 },
  pressed: { opacity: 0.6 },
  disc: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  strike: { textDecorationLine: 'line-through' },
});
