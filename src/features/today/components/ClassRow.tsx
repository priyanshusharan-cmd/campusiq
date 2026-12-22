import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { WeatherIcon } from '@/components/sky';
import { Icon, PressableScale, statusLooks, Text } from '@/components/ui';
import { formatTime } from '@/lib/dateUtils';
import { describeOutlook, getWeather } from '@/lib/forecast';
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

/** One class in a day: when, what, where, and whether it can be missed. */
export function ClassRow({ entry, attendance, status, started, onPress, onMark }: ClassRowProps) {
  const { colors } = useTheme();
  const look = status ? statusLooks[status] : undefined;
  const outlook = attendance ? describeOutlook(attendance) : undefined;
  const belowTarget = attendance !== undefined && getWeather(attendance) === 'rain';
  const showsOutlook = !look && !started;
  const note = look?.label ?? (started ? 'Not marked yet' : outlook);
  const place = [entry.type === 'lab' ? 'Lab' : null, entry.room, entry.faculty].filter(Boolean).join(', ');
  const canMark = onMark !== undefined && (started || status !== undefined);

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[formatTime(entry.startTime), entry.subjectName, place, note].filter(Boolean).join(', ')}
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed ? { opacity: 0.6 } : null]}
      >
        <Text variant="bodySemiBold" tone="secondary" tabular style={styles.time}>
          {formatTime(entry.startTime)}
        </Text>
        <View style={styles.text}>
          <Text variant="bodySemiBold">{entry.subjectName}</Text>
          {place ? (
            <Text variant="small" tone="secondary" numberOfLines={1}>
              {place}
            </Text>
          ) : null}
          {note ? (
            <Text variant="small" tone={belowTarget && showsOutlook ? 'danger' : 'secondary'}>
              {note}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {canMark ? (
        <PressableScale
          accessibilityLabel={`${status ? 'Change' : 'Mark'} attendance for ${entry.subjectName}`}
          onPress={onMark}
          style={[styles.mark, { backgroundColor: look ? colors[look.background] : colors.primarySoft }]}
        >
          <Icon name={look?.icon ?? 'create-outline'} size={21} color={look ? colors[look.color] : colors.onPrimarySoft} />
        </PressableScale>
      ) : attendance ? (
        <View style={styles.weather}>
          <WeatherIcon weather={getWeather(attendance)} size={34} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  main: { flex: 1, flexDirection: 'row', gap: spacing.md, minHeight: 60, paddingVertical: 11 },
  time: { width: 80 },
  text: { flex: 1, minWidth: 0 },
  mark: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
  weather: { width: MIN_TOUCH, alignItems: 'center' },
});
