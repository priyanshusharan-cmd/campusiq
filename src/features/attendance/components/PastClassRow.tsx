import { format, parseISO } from 'date-fns';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, statusLooks, Text } from '@/components/ui';
import { formatShortTime, formatTime } from '@/lib/dateUtils';
import type { HistoryStatus } from '@/lib/subjectAttendance';
import { spacing, useTheme } from '@/theme';
import type { PastClass } from '../classHistory';

interface PastClassRowProps {
  item: PastClass;
  onPress: () => void;
}

/** Shorter than the calendar legend, to fit in one line with the time and room. */
const STATUS_WORDS: Record<HistoryStatus, string> = { present: 'attended', assumed: 'not marked', absent: 'missed', cancelled: 'cancelled', holiday: 'holiday' };

function describeClass({ entry, type, status }: PastClass, formatStart: (time: string) => string): string {
  const facts = entry ? [formatStart(entry.startTime), type === 'lab' ? 'lab' : null, entry.room] : ['No longer in your timetable'];
  return [...facts, STATUS_WORDS[status]].filter(Boolean).join(', ');
}

/** One past class. Pressing it changes its mark. */
export function PastClassRow({ item, onPress }: PastClassRowProps) {
  const { colors } = useTheme();
  const look = statusLooks[item.status];
  const day = parseISO(item.date);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${format(day, 'EEEE d MMMM')}, ${describeClass(item, formatTime)}`}
      accessibilityHint="Changes the mark"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? { backgroundColor: colors.surfacePressed } : null]}
    >
      <View style={styles.text}>
        <Text variant="bodySemiBold">{format(day, 'EEE d MMM')}</Text>
        <Text variant="small" tone={item.status === 'absent' ? 'danger' : 'secondary'}>
          {describeClass(item, formatShortTime)}
        </Text>
      </View>
      <Icon name={look.icon} size={22} color={item.status === 'absent' ? colors.danger : colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 62, paddingVertical: 10, paddingHorizontal: spacing.lg },
  text: { flex: 1, minWidth: 0 },
});
