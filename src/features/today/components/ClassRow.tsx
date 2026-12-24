import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { WeatherIcon } from '@/components/sky';
import { Icon, statusLooks, Text } from '@/components/ui';
import { formatShortTime, formatTime } from '@/lib/dateUtils';
import { describeOutlookBriefly, getWeather } from '@/lib/forecast';
import { capitalise } from '@/lib/text';
import { spacing, useTheme } from '@/theme';
import type { AttendanceStatus, SubjectAttendance, TimetableEntryWithSubject } from '@/types';

interface ClassRowProps {
  entry: TimetableEntryWithSubject;
  attendance?: SubjectAttendance;
  status?: AttendanceStatus;
  /** The class has started, so it is marked or waits to be. */
  started: boolean;
  /** What a tap does, for screen readers. */
  hint: string;
  onPress: () => void;
}

/** "Room 203, don't miss it" from whatever is known about the class. */
function describeClass({ entry, attendance, status, started }: Pick<ClassRowProps, 'entry' | 'attendance' | 'status' | 'started'>): string {
  const state = status ? statusLooks[status].label.toLowerCase() : started ? 'not marked' : attendance ? describeOutlookBriefly(attendance) : '';
  return capitalise([entry.room.trim() || entry.faculty.trim(), state].filter(Boolean).join(', '));
}

/** One class in a day: when, what, where, and how it went or whether it can be missed. */
export function ClassRow({ entry, attendance, status, started, hint, onPress }: ClassRowProps) {
  const { colors } = useTheme();
  const settled = status !== undefined || started;
  const weather = attendance && !settled ? getWeather(attendance) : undefined;
  const isUrgent = weather === 'rain';
  const note = describeClass({ entry, attendance, status, started });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[formatTime(entry.startTime), entry.subjectName, note].filter(Boolean).join(', ')}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
    >
      <Text variant="bodySemiBold" tone="secondary" tabular style={styles.time}>
        {formatShortTime(entry.startTime)}
      </Text>
      <View style={styles.text}>
        <Text variant="bodySemiBold">{entry.subjectName}</Text>
        {note ? (
          <Text variant={isUrgent ? 'smallSemiBold' : 'small'} tone={isUrgent ? 'danger' : 'secondary'}>
            {note}
          </Text>
        ) : null}
      </View>
      {status ? <Icon name={statusLooks[status].icon} size={24} color={colors[statusLooks[status].color]} /> : null}
      {weather ? <WeatherIcon weather={weather} size={34} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 62, paddingVertical: spacing.sm },
  pressed: { opacity: 0.6 },
  time: { width: 54 },
  text: { flex: 1, minWidth: 0 },
});
