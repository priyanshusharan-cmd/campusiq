import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet } from 'react-native';
import { Slider } from '@/components/form';
import { SubjectTile } from '@/components/subject';
import { Card, EmptyState, ListRow, RowGroup, Screen, Section, Text } from '@/components/ui';
import { getWeather } from '@/lib/forecast';
import { useActiveSubjects, useSettingsStore, useSubjectAttendance } from '@/stores';
import { spacing } from '@/theme';
import { SubjectTargetSheet } from './components/SubjectTargetSheet';
import { useSheetItem } from './hooks/useSheetItem';

/** Colleges rarely ask for less, and the shorter range makes the slider easier to set. */
const LOWEST_TARGET = 50;

function describeResult(belowTarget: number, total: number): string {
  if (belowTarget === 0) return total === 1 ? 'Your subject meets its target.' : 'All your subjects meet their target.';
  return `${belowTarget} of ${total} ${total === 1 ? 'subject is' : 'subjects are'} below target.`;
}

/** The attendance a student aims for, overall and per subject. Changes apply right away. */
export default function AttendanceGoalsScreen() {
  const router = useRouter();
  const subjects = useActiveSubjects();
  const attendance = useSubjectAttendance();
  const target = useSettingsStore((s) => s.attendanceTarget);
  const setTarget = useSettingsStore((s) => s.setAttendanceTarget);
  const editing = useSheetItem<string>();
  const editingSubject = subjects.find((subject) => subject.id === editing.item);
  const editingAttendance = attendance.find((item) => item.subjectId === editing.item);
  const counted = attendance.filter((item) => item.totalClasses > 0);

  return (
    <Screen title="Attendance target" subtitle="Most colleges ask for 75% or 85%.">
      <Section footnote="Used for every subject without its own target.">
        <Card style={styles.card}>
          <Slider label="Overall target" value={target} onChange={setTarget} min={Math.min(LOWEST_TARGET, target)} max={100} format={(value) => `${value}%`} />
          {counted.length > 0 ? <Text tone="secondary">{describeResult(counted.filter((item) => getWeather(item) === 'rain').length, counted.length)}</Text> : null}
        </Card>
      </Section>
      {subjects.length > 0 ? (
        <Section title="Each subject">
          <RowGroup>
            {subjects.map(({ id, name, code, color, icon, attendanceTarget }) => (
              <ListRow
                key={id}
                leading={<SubjectTile name={name} code={code} color={color} icon={icon} />}
                title={name}
                subtitle={attendanceTarget === undefined ? 'Overall target' : 'Own target'}
                value={`${attendanceTarget ?? target}%`}
                onPress={() => editing.open(id)}
              />
            ))}
          </RowGroup>
        </Section>
      ) : (
        <EmptyState icon="book-outline" title="No subjects yet" message="Once you add subjects, each can have its own target." action={{ label: 'Add a subject', onPress: () => router.push('/create-subject') }} />
      )}
      {editingSubject && editingAttendance ? (
        <SubjectTargetSheet key={editingSubject.id} subject={editingSubject} attendance={editingAttendance} visible={editing.isOpen} onClose={editing.close} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
});
