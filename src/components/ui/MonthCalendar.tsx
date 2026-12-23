import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, isSameYear, startOfMonth, startOfWeek } from 'date-fns';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { spacing, useTheme } from '@/theme';
import { type DayMark, getDayDisc, legendLabels, statusLooks } from './attendanceStatus';
import { IconButton } from './IconButton';
import { Text } from './Text';

interface MonthCalendarProps {
  /** Status for a date such as "2026-12-22", or undefined when nothing happened. */
  getStatus: (date: string) => DayMark | undefined;
  onPressDay: (date: string) => void;
  /** 0 is Monday and 1 is Sunday, as saved in settings. */
  weekStartsOn: 0 | 1;
  initialMonth?: Date;
  /** Statuses explained above the days. */
  legend: readonly DayMark[];
}

/** How many statuses fit beside the month's name. */
const INLINE_LEGEND = 2;

export function MonthCalendar({ getStatus, onPressDay, weekStartsOn, initialMonth, legend }: MonthCalendarProps) {
  const { colors } = useTheme();
  const now = new Date();
  const [month, setMonth] = useState(() => startOfMonth(initialMonth ?? now));
  const today = format(now, 'yyyy-MM-dd');
  const days = useMemo(() => {
    const options = { weekStartsOn: weekStartsOn === 1 ? 0 : 1 } as const;
    return eachDayOfInterval({ start: startOfWeek(month, options), end: endOfWeek(endOfMonth(month), options) });
  }, [month, weekStartsOn]);

  return (
    <View>
      <View style={styles.header}>
        <View style={styles.month}>
          <Text variant="h3" accessibilityLiveRegion="polite">
            {format(month, isSameYear(month, now) ? 'MMMM' : 'MMMM yyyy')}
          </Text>
          <IconButton icon="chevron-back" label="Previous month" color={colors.textSecondary} onPress={() => setMonth((current) => addMonths(current, -1))} />
          <IconButton icon="chevron-forward" label="Next month" color={colors.textSecondary} onPress={() => setMonth((current) => addMonths(current, 1))} style={styles.next} />
        </View>
        <Legend statuses={legend.slice(0, INLINE_LEGEND)} />
      </View>
      {legend.length > INLINE_LEGEND ? (
        <View style={styles.moreLegend}>
          <Legend statuses={legend.slice(INLINE_LEGEND)} />
        </View>
      ) : null}

      <View style={styles.week} aria-hidden>
        {days.slice(0, 7).map((day) => (
          <Text key={day.getDay()} variant="smallSemiBold" tone="secondary" align="center" style={styles.cell}>
            {format(day, 'EEEEE')}
          </Text>
        ))}
      </View>

      <View style={styles.week}>
        {days.map((day) => {
          const date = format(day, 'yyyy-MM-dd');
          if (!isSameMonth(day, month)) return <View key={date} style={styles.cell} />;
          return <Day key={date} day={day} status={getStatus(date)} isToday={date === today} onPress={() => onPressDay(date)} />;
        })}
      </View>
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
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.md },
  month: { flexDirection: 'row', alignItems: 'center', flexGrow: 1 },
  /** Two arrows read as one control when they stand close together. */
  next: { marginLeft: -spacing.md },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 0 },
  moreLegend: { marginTop: -spacing.sm, paddingBottom: spacing.xs },
  /** Tall enough to keep its distance from the days when it wraps below the month. */
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 28 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  week: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%` },
  day: { alignItems: 'center', paddingVertical: 3 },
  pressed: { opacity: 0.6 },
  disc: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  strike: { textDecorationLine: 'line-through' },
});
