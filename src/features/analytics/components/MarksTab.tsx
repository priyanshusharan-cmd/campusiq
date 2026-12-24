import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyState, Meter, RowGroup, Section, Text } from '@/components/ui';
import { formatMarks, isMarked, listTests } from '@/lib/assessments';
import { useGradingSettings } from '@/features/grading/hooks/useGradingSettings';
import { getSubjectComponents } from '@/lib/gradingEngine';
import { spacing } from '@/theme';
import type { AssessmentComponent } from '@/types';
import type { Analytics } from '../hooks/useAnalytics';
import { CardGrid } from './CardGrid';

function TestBar({ test: { name, earnedMarks, maxMarks } }: { test: AssessmentComponent }) {
  const marks = earnedMarks == null ? 'Not yet' : `${formatMarks(earnedMarks)} of ${formatMarks(maxMarks)}`;
  return (
    <View accessible accessibilityLabel={`${name}, ${marks}`} style={styles.test}>
      <View style={styles.labels}>
        <Text style={styles.name}>{name}</Text>
        <Text variant={earnedMarks == null ? 'body' : 'bodySemiBold'} tone={earnedMarks == null ? 'secondary' : 'primary'} tabular>
          {marks}
        </Text>
      </View>
      {earnedMarks == null ? null : <Meter value={maxMarks > 0 ? (earnedMarks / maxMarks) * 100 : 0} accessibilityLabel={`${name} marks`} />}
    </View>
  );
}

/** Every mark entered this semester, test by test. */
export function MarksTab({ analytics: { outlook } }: { analytics: Analytics }) {
  const router = useRouter();
  const settings = useGradingSettings();
  const marked = outlook.subjects
    .map((subject) => ({ subject, tests: listTests(getSubjectComponents(subject, settings)) }))
    .filter(({ tests }) => tests.some(isMarked));

  if (marked.length === 0) {
    return (
      <EmptyState
        icon="school-outline"
        title="No Marks Yet"
        message="Open a subject in Grades and add its first marks."
        action={{ label: 'Grades', onPress: () => router.navigate('/gpa?tab=goals') }}
      />
    );
  }
  return (
    <CardGrid>
      {marked.map(({ subject, tests }) => (
        <Section key={subject.id} title={subject.name}>
          <RowGroup>
            {tests.map((test) => (
              <TestBar key={test.id} test={test} />
            ))}
          </RowGroup>
        </Section>
      ))}
    </CardGrid>
  );
}

const styles = StyleSheet.create({
  test: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: 12 },
  labels: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  name: { flex: 1, minWidth: 0 },
});
