import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, EmptyState, RowGroup, Screen, Section, StatRow } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { useOverallAttendance, useSubjectAttendance, useTimetableStore } from '@/stores';
import { spacing } from '@/theme';
import { MarkTodaySheet } from './components/MarkTodaySheet';
import { OutlookRow } from './components/OutlookRow';
import { OverallAnswer } from './components/OverallAnswer';
import { TargetLegend } from './components/TargetLegend';
import { TrendSection } from './components/TrendSection';
import { sortByUrgency } from './overview';

function describeUnmarked(count: number): string | undefined {
  if (count === 0) return undefined;
  return count === 1 ? '1 class was never marked, so it counts as attended.' : `${count} classes were never marked, so they count as attended.`;
}

export default function AttendanceScreen() {
  const { isWide } = useLayout();
  const router = useRouter();
  const overall = useOverallAttendance();
  const attendance = useSubjectAttendance();
  const entries = useTimetableStore((s) => s.entries);
  const hasTimetable = entries.some((entry) => attendance.some((item) => item.subjectId === entry.subjectId));
  const [marking, setMarking] = useState(false);
  const subjects = useMemo(() => sortByUrgency(attendance), [attendance]);

  // Without these there is nothing to count, so the missing step is all the screen shows.
  const setup =
    subjects.length === 0 ? (
      <EmptyState
        icon="book-outline"
        title="Add your subjects first"
        message="Then this screen shows how many classes you can miss in each one."
        action={{ label: 'Add a subject', onPress: () => router.push('/create-subject') }}
      />
    ) : overall.total === 0 && !hasTimetable ? (
      <EmptyState
        icon="calendar-outline"
        title="Add your weekly classes"
        message="Then this screen shows how many you can miss in each subject."
        action={{ label: 'Add a class', onPress: () => router.push('/create-class') }}
      />
    ) : null;
  if (setup) {
    return (
      <Screen title="Attendance" back={false}>
        {setup}
      </Screen>
    );
  }

  const sharedTarget = subjects.every((item) => item.target === overall.target) ? overall.target : undefined;
  const list = (
    <View style={styles.list}>
      <RowGroup>
        {subjects.map((item) => (
          <OutlookRow key={item.subjectId} attendance={item} onPress={() => router.push({ pathname: '/attendance/[id]', params: { id: item.subjectId, tab: 'attendance' } })} />
        ))}
      </RowGroup>
      <TargetLegend target={sharedTarget} />
    </View>
  );
  const numbers = overall.total > 0 ? (
    <>
      <Section footnote={describeUnmarked(overall.assumed)}>
        <StatRow
          stats={[
            { label: 'Attended', value: String(overall.present) },
            { label: 'Missed', value: String(overall.absent) },
            { label: 'Can miss', value: Number.isFinite(overall.canMiss) ? String(overall.canMiss) : 'Any' },
          ]}
        />
      </Section>
      <TrendSection target={overall.target} />
    </>
  ) : null;

  return (
    <Screen title="Attendance" back={false} width="page" contentStyle={styles.content} actions={<Button label="Mark today" size="sm" onPress={() => setMarking(true)} style={styles.mark} />}>
      <OverallAnswer overall={overall} />
      {isWide ? (
        <View style={styles.columns}>
          <View style={styles.column}>{list}</View>
          <View style={styles.column}>{numbers}</View>
        </View>
      ) : (
        <>
          {list}
          {numbers ? <View style={styles.numbers}>{numbers}</View> : null}
        </>
      )}
      <MarkTodaySheet visible={marking} onClose={() => setMarking(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  mark: { alignSelf: 'center' },
  content: { gap: 14 },
  list: { gap: spacing.md },
  numbers: { gap: spacing['2xl'] },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl },
  column: { flex: 1, minWidth: 0, gap: spacing['2xl'] },
});
