import { parseISO } from 'date-fns';
import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { MonthCalendar, Text, type DayMark } from '@/components/ui';
import { useCurrentMinute, useSettingsStore } from '@/stores';
import { layout, spacing } from '@/theme';
import { getDayMarks, type DaySources } from '../dayMarks';
import { Panel } from './Panel';

interface MonthViewProps {
  /** The month to open on contains this date. */
  date: string;
  sources: DaySources;
  onPressDay: (date: string) => void;
}

/** Explained when a day uses them. Attended and missed always are. */
const RARER_MARKS: readonly DayMark[] = ['mixed', 'cancelled', 'assumed', 'holiday', 'exam'];

/** A month of attendance, holidays and exam days. */
export function MonthView({ date, sources, onPressDay }: MonthViewProps) {
  const weekStartsOn = useSettingsStore((s) => s.weekStartsOn);
  const now = useCurrentMinute();
  const marks = useMemo(() => getDayMarks(sources, now), [sources, now]);
  const used = new Set(Object.values(marks));

  return (
    <Panel phoneStyle={styles.phone} wideStyle={styles.wide}>
      <MonthCalendar getStatus={(day) => marks[day]} onPressDay={onPressDay} weekStartsOn={weekStartsOn} initialMonth={parseISO(date)} legend={['present', 'absent', ...RARER_MARKS.filter((mark) => used.has(mark))]} />
      <Text variant="small" tone="secondary" style={styles.hint}>
        Tap a day to mark all its classes at once, or to make it a holiday or exam day.
      </Text>
    </Panel>
  );
}

const styles = StyleSheet.create({
  phone: { paddingHorizontal: layout.gutter },
  wide: { width: '100%', maxWidth: layout.contentMaxWidth },
  hint: { marginTop: spacing.sm },
});
