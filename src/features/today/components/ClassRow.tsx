import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { WeatherIcon } from '@/components/sky';
import { Icon, PressableScale, statusLooks, Text } from '@/components/ui';
import { formatShortTime, formatTime } from '@/lib/dateUtils';
import { describeOutlookBriefly, getWeather } from '@/lib/forecast';
import { MIN_TOUCH, spacing, useTheme } from '@/theme';
import type { AttendanceStatus, SubjectAttendance, TimetableEntryWithSubject } from '@/types';

interface ClassRowProps {
  entry: TimetableEntryWithSubject;
  attendance?: SubjectAttendance;
  status?: AttendanceStatus;
  /** The class has started, so it can be marked. */
  started: boolean;
  onPress: () => void;
  /** Leave out for classes on other days. */
  onMark?: () => void;
}

/** "Room 203, don't miss it" from whatever is known about the class. */
function describeClass({ entry, attendance, status, started }: Pick<ClassRowProps, 'entry' | 'attendance' | 'status' | 'started'>): string {
  const state = status ? statusLooks[status].label.toLowerCase() : started ? 'not marked yet' : attendance ? describeOutlookBriefly(attendance) : '';
  const note = [entry.room.trim() || entry.faculty.trim(), state].filter(Boolean).join(', ');
  return note.charAt(0).toUpperCase() + note.slice(1);
}

/** One class in a day: when, what, where, and whether it can be missed. */
export function ClassRow({ entry, attendance, status, started, onPress, onMark }: ClassRowProps) {
  const { colors } = useTheme();
  const settled = status !== undefined || started;
  const weather = attendance ? getWeather(attendance) : undefined;
  const isUrgent = weather === 'rain' && !settled;
  const note = describeClass({ entry, attendance, status, started });

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${formatTime(entry.startTime)}, ${entry.subjectName}, ${note}`}
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed ? styles.pressed : null]}
      >
        <Text variant="bodySemiBold" tone="secondary" tabular style={styles.time}>
          {formatShortTime(entry.startTime)}
        </Text>
        <View style={styles.text}>
          <Text variant="bodySemiBold">{entry.subjectName}</Text>
          <Text variant={isUrgent ? 'smallSemiBold' : 'small'} tone={isUrgent ? 'danger' : 'secondary'}>
            {note}
          </Text>
        </View>
      </Pressable>
      {onMark && settled ? (
        <PressableScale accessibilityLabel={`${status ? 'Change' : 'Mark'} attendance for ${entry.subjectName}`} onPress={onMark} style={styles.trailing}>
          {status ? (
            <Icon name={statusLooks[status].icon} size={24} color={colors[statusLooks[status].color]} />
          ) : (
            <Text variant="bodySemiBold" tone="accent">
              Mark
            </Text>
          )}
        </PressableScale>
      ) : weather ? (
        <View style={styles.trailing}>
          <WeatherIcon weather={weather} size={34} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 62, paddingVertical: spacing.sm },
  pressed: { opacity: 0.6 },
  time: { width: 48 },
  text: { flex: 1, minWidth: 0 },
  trailing: { minWidth: MIN_TOUCH, minHeight: MIN_TOUCH, alignItems: 'flex-end', justifyContent: 'center' },
});
