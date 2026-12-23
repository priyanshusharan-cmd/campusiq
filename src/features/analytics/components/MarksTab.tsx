import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Meter, RowGroup, Section, Text } from '@/components/ui';
import { formatMarks, isMarked, listTests } from '@/features/academics/assessments';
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

  return (
    <CardGrid>
      {outlook.subjects.map((subject) => {
        const tests = listTests(getSubjectComponents(subject, settings));
        const hasMarks = tests.some(isMarked);
        const open = () => router.push({ pathname: '/subject-detail', params: { id: subject.id } });
        return (
          <Section key={subject.id} title={subject.name} action={{ label: hasMarks ? 'Edit' : 'Add marks', onPress: open }} footnote={hasMarks ? undefined : 'No marks yet.'}>
            {hasMarks ? (
              <RowGroup>
                {tests.map((test) => (
                  <TestBar key={test.id} test={test} />
                ))}
              </RowGroup>
            ) : null}
          </Section>
        );
      })}
    </CardGrid>
  );
}

const styles = StyleSheet.create({
  test: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: 12 },
  labels: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  name: { flex: 1, minWidth: 0 },
});
