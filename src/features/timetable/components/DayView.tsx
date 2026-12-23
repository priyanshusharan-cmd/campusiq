import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Section } from '@/components/ui';
import { OutlookRow } from '@/components/subject/OutlookRow';
import { useLayout } from '@/hooks/useLayout';
import { layout, spacing, useTheme } from '@/theme';
import type { SubjectAttendance, TimeSlot } from '@/types';
import type { DaySchedule, ScheduledClass } from '../daySchedule';
import { DayPicker } from './DayPicker';
import { DayTimeline } from './DayTimeline';
import { DayWithoutClasses } from './DayWithoutClasses';
import type { FreeTime } from './FreeTimeMenu';

interface DayViewProps {
  week: readonly DaySchedule[];
  day: DaySchedule;
  collegeHours: TimeSlot;
  now: Date;
  onSelect: (date: string) => void;
  onPressClass: (item: ScheduledClass) => void;
  onPressFree: (slot: FreeTime) => void;
  onAddClass: () => void;
  onChangeDay: () => void;
}

/** Each subject once, in the order of the day. */
function listAttendance(classes: readonly ScheduledClass[]): SubjectAttendance[] {
  const bySubject = new Map(classes.flatMap(({ attendance }) => (attendance ? [[attendance.subjectId, attendance]] : [])));
  return [...bySubject.values()];
}

/** One day of classes, with the rest of the week one tap away. */
export function DayView({ week, day, collegeHours, now, onSelect, onPressClass, onPressFree, onAddClass, onChangeDay }: DayViewProps) {
  const { colors } = useTheme();
  const { isWide } = useLayout();
  const router = useRouter();
  const hasClasses = day.classes.length > 0;

  const picker = <DayPicker days={week} selected={day.date} onSelect={onSelect} />;
  const content = hasClasses ? (
    <>
      <DayTimeline day={day} collegeHours={collegeHours} now={now} onPressClass={onPressClass} onPressFree={(slot) => onPressFree({ date: day.date, ...slot })} />
      <Button label="Mark the whole day" variant="secondary" size="sm" onPress={onChangeDay} style={styles.wholeDay} />
    </>
  ) : (
    <DayWithoutClasses day={day} onAddClass={onAddClass} onChangeDay={onChangeDay} />
  );

  if (!isWide) {
    return (
      <View style={styles.day}>
        <View style={styles.inset}>{picker}</View>
        {content}
      </View>
    );
  }
  return (
    <View style={styles.day}>
      {picker}
      <View style={styles.columns}>
        <Card padding={0} style={styles.main}>
          <View style={styles.timeline}>{content}</View>
        </Card>
        {hasClasses ? (
          <View style={styles.side}>
            <Section title="Attendance in these subjects">
              <Card padding={0}>
                {listAttendance(day.classes).map((item, index) => (
                  <View key={item.subjectId} style={index > 0 ? [styles.divided, { borderTopColor: colors.divider }] : null}>
                    <OutlookRow attendance={item} onPress={() => router.push({ pathname: '/attendance/[id]', params: { id: item.subjectId, tab: 'attendance' } })} />
                  </View>
                ))}
              </Card>
            </Section>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  day: { gap: 18 },
  wholeDay: { alignSelf: 'center' },
  inset: { paddingHorizontal: layout.gutter },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl },
  main: { flex: 1.5, minWidth: 0 },
  timeline: { paddingVertical: spacing.lg },
  side: { flex: 1, minWidth: 0 },
  divided: { borderTopWidth: StyleSheet.hairlineWidth },
});
