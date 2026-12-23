import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WeatherIcon } from '@/components/sky';
import { AttendanceStatusSheet, Button, showToast, Text } from '@/components/ui';
import { formatTime } from '@/lib/dateUtils';
import { answerSkip, getWeather } from '@/lib/forecast';
import { calcAttendancePercentage } from '@/lib/attendanceUtils';
import { formatPercent } from '@/lib/percent';
import { spacing } from '@/theme';
import type { AttendanceStatus, SubjectAttendance, TimetableEntryWithSubject } from '@/types';
import { getMarkLabel } from '@/components/ui/attendanceStatus';

interface NextClassAnswerProps {
  entry: TimetableEntryWithSubject;
  attendance: SubjectAttendance;
  /** True while the class is running. */
  inProgress: boolean;
  status?: AttendanceStatus;
  onMark: (status: AttendanceStatus) => void;
  onClear: () => void;
}

const MARKED: Record<AttendanceStatus, string> = {
  present: "You're going",
  absent: "You're skipping this one",
  cancelled: 'This class is cancelled',
  holiday: 'This class is off for a holiday',
};

/** Answers "can I skip it?" for the class that is next or running, and records the decision. */
export function NextClassAnswer({ entry, attendance, inProgress, status, onMark, onClear }: NextClassAnswerProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const { present, totalClasses } = attendance;
  const answer = answerSkip(attendance, calcAttendancePercentage(present, totalClasses + 1));

  const mark = (next: AttendanceStatus) => {
    onMark(next);
    showToast(`Marked as ${getMarkLabel(next, !inProgress).toLowerCase()}`, { label: 'Undo', onPress: onClear });
  };

  return (
    <View style={styles.answer}>
      <View style={styles.top}>
        <WeatherIcon weather={getWeather(attendance)} size={48} />
        <View style={styles.text}>
          <Text variant="h2" heading>
            {status ? MARKED[status] : answer.title}
          </Text>
          <Text tone="secondary">
            {status ? `${entry.subjectName} is at ${formatPercent(attendance.percentage, attendance.target)}.` : answer.detail}
          </Text>
        </View>
      </View>
      {status ? (
        <Button label="Change" variant="secondary" block onPress={() => setSheetOpen(true)} />
      ) : (
        <View style={styles.buttons}>
          <Button label={inProgress ? "I'm here" : "I'm going"} onPress={() => mark('present')} style={styles.button} />
          <Button label={inProgress ? "I'm not there" : "I'll skip it"} variant="secondary" onPress={() => mark('absent')} style={styles.button} />
        </View>
      )}
      <AttendanceStatusSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        subjectName={entry.subjectName}
        when={`Today, ${formatTime(entry.startTime)}`}
        isPlan={!inProgress}
        current={status}
        onSelect={onMark}
        onClear={onClear}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  answer: { gap: spacing.lg },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  text: { flex: 1, gap: 2 },
  buttons: { flexDirection: 'row', gap: 10 },
  button: { flex: 1 },
});
