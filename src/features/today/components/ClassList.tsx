import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AttendanceStatusSheet } from '@/components/ui';
import { formatTime } from '@/lib/dateUtils';
import { timeToMinutes } from '@/lib/schedule';
import { useTheme } from '@/theme';
import type { AttendanceStatus, SubjectAttendance, TimetableEntryWithSubject } from '@/types';
import { ClassRow } from './ClassRow';

interface ClassListProps {
  classes: readonly TimetableEntryWithSubject[];
  attendance: readonly SubjectAttendance[];
  /** Present only for today's classes, which can be marked. */
  today?: {
    now: Date;
    getStatus: (entryId: string) => AttendanceStatus | undefined;
    onMark: (entry: TimetableEntryWithSubject, status: AttendanceStatus) => void;
    onClear: (entry: TimetableEntryWithSubject) => void;
  };
}

export function ClassList({ classes, attendance, today }: ClassListProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const [marking, setMarking] = useState<TimetableEntryWithSubject | null>(null);
  const bySubject = useMemo(() => new Map(attendance.map((item) => [item.subjectId, item])), [attendance]);
  const minute = today ? today.now.getHours() * 60 + today.now.getMinutes() : 0;

  return (
    <View>
      {classes.map((entry, index) => (
        <View key={entry.id} style={index > 0 ? [styles.divider, { borderTopColor: colors.divider }] : null}>
          <ClassRow
            entry={entry}
            attendance={bySubject.get(entry.subjectId)}
            status={today?.getStatus(entry.id)}
            started={today !== undefined && timeToMinutes(entry.startTime) <= minute}
            onPress={() => router.push({ pathname: '/attendance/[id]', params: { id: entry.subjectId, tab: 'overview' } })}
            onMark={today ? () => setMarking(entry) : undefined}
          />
        </View>
      ))}
      {today ? (
        <AttendanceStatusSheet
          visible={marking !== null}
          onClose={() => setMarking(null)}
          subjectName={marking?.subjectName ?? ''}
          when={marking ? `Today, ${formatTime(marking.startTime)}` : ''}
          current={marking ? today.getStatus(marking.id) : undefined}
          onSelect={(status) => {
            if (!marking) return;
            if (status) today.onMark(marking, status);
            else today.onClear(marking);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
});
