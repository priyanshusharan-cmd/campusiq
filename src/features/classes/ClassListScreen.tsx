import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, EmptyState, Screen } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { useActiveSubjects, useTimetableStore } from '@/stores';
import { spacing } from '@/theme';
import type { ID } from '@/types';
import { countClasses, countSubjects, groupClassesBySubject, type SubjectClasses } from './classList';
import { SubjectClassesCard } from './components/SubjectClassesCard';

/** This semester's classes, subject by subject. */
export default function ClassListScreen() {
  const router = useRouter();
  const { isWide } = useLayout();
  const subjects = useActiveSubjects();
  const entries = useTimetableStore((s) => s.entries);
  const groups = groupClassesBySubject(subjects, entries);
  const total = groups.reduce((sum, { classes }) => sum + classes.length, 0);
  const columns = isWide ? [groups.filter((_, index) => index % 2 === 0), groups.filter((_, index) => index % 2 === 1)] : [groups];

  const addClass = (subjectId?: ID) => router.push({ pathname: '/create-class', params: subjectId ? { subjectId } : {} });
  const editClass = (editId: ID) => router.push({ pathname: '/create-class', params: { editId } });

  const renderGroup = ({ subject, classes }: SubjectClasses) => <SubjectClassesCard key={subject.id} subject={subject} classes={classes} onAdd={addClass} onEdit={editClass} />;

  if (groups.length === 0) {
    return (
      <Screen title="Classes">
        <EmptyState icon="book-outline" title="Add your subjects first" message="Then add the classes of each one, or import a whole timetable." action={{ label: 'Open subjects', onPress: () => router.push('/academics/subjects') }} />
      </Screen>
    );
  }

  return (
    <Screen
      title="Classes"
      subtitle={`${countClasses(total)} in ${countSubjects(groups.length)}`}
      width="page"
      actions={<Button label="Add" size="sm" onPress={() => addClass()} accessibilityHint="Adds a class" />}
    >
      <View style={styles.columns}>
        {columns.map((column, index) => (
          <View key={index} style={styles.column}>
            {column.map(renderGroup)}
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl },
  column: { flex: 1, minWidth: 0, gap: spacing.lg },
});
