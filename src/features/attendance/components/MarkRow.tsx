import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from '@/components/ui';
import { StatusChoices, type StatusChoice } from '@/features/timetable/components/StatusChoices';
import { formatShortTime, formatTime } from '@/lib/dateUtils';
import { spacing } from '@/theme';
import type { AttendanceStatus, TimetableEntryWithSubject } from '@/types';

interface MarkRowProps {
  entry: TimetableEntryWithSubject;
  hasStarted: boolean;
  status?: AttendanceStatus;
  /** Undefined removes the mark. */
  onChange: (status: AttendanceStatus | undefined) => void;
}

const CALLED_OFF: readonly StatusChoice[] = [
  { status: 'cancelled', label: 'Cancelled' },
  { status: 'holiday', label: 'Holiday' },
];
const HAPPENED: readonly StatusChoice[] = [{ status: 'present', label: 'Attended' }, { status: 'absent', label: 'Missed' }, ...CALLED_OFF];
const PLANNED: readonly StatusChoice[] = [{ status: 'present', label: 'Going' }, { status: 'absent', label: 'Skipping' }, ...CALLED_OFF];

/** One of today's classes with a button for each answer. */
export function MarkRow({ entry, hasStarted, status, onChange }: MarkRowProps) {
  const details = (time: string) => [time, entry.type === 'lab' ? 'lab' : null, entry.room].filter(Boolean).join(', ');
  return (
    <View style={styles.row}>
      <View style={styles.header}>
        <View accessible accessibilityLabel={`${entry.subjectName}, ${details(formatTime(entry.startTime))}`} style={styles.text}>
          <Text variant="bodySemiBold">{entry.subjectName}</Text>
          <Text variant="small" tone="secondary">
            {details(formatShortTime(entry.startTime))}
          </Text>
        </View>
        {status ? <Button label="Clear" variant="quiet" size="sm" accessibilityHint={`Removes the mark of ${entry.subjectName}`} onPress={() => onChange(undefined)} style={styles.clear} /> : null}
      </View>
      <StatusChoices choices={hasStarted ? HAPPENED : PLANNED} current={status} onSelect={onChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingBottom: spacing.xs },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 41 },
  text: { flex: 1, minWidth: 0 },
  /** The label ends where the buttons below it do. */
  clear: { marginRight: -spacing.lg },
});
