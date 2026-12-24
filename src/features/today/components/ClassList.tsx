import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { timeToMinutes } from '@/lib/schedule';
import { useTheme } from '@/theme';
import type { AttendanceStatus, SubjectAttendance, TimetableEntryWithSubject } from '@/types';
import { ClassRow } from './ClassRow';

interface ClassListProps {
  classes: readonly TimetableEntryWithSubject[];
  attendance: readonly SubjectAttendance[];
  /** Present only for today's classes. They open to be marked, others open their subject. */
  today?: {
    now: Date;
    getStatus: (entryId: string) => AttendanceStatus | undefined;
    onOpen: (entry: TimetableEntryWithSubject) => void;
  };
}

export function ClassList({ classes, attendance, today }: ClassListProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const bySubject = useMemo(() => new Map(attendance.map((item) => [item.subjectId, item])), [attendance]);
  const minute = today ? today.now.getHours() * 60 + today.now.getMinutes() : 0;
  const openSubject = ({ subjectId }: TimetableEntryWithSubject) => router.push({ pathname: '/attendance/[id]', params: { id: subjectId, tab: 'overview' } });

  return (
    <View>
      {classes.map((entry, index) => (
        <View key={entry.id} style={index > 0 ? [styles.divider, { borderTopColor: colors.divider }] : null}>
          <ClassRow
            entry={entry}
            attendance={bySubject.get(entry.subjectId)}
            status={today?.getStatus(entry.id)}
            started={today !== undefined && timeToMinutes(entry.startTime) <= minute}
            hint={today ? 'Mark attendance, edit or delete' : 'Opens the subject'}
            onPress={() => (today ? today.onOpen(entry) : openSubject(entry))}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
});
