import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Text } from '@/components/ui';
import { spacing } from '@/theme';
import type { GradeBoundary } from '@/types';
import { formatMarks } from '@/lib/assessments';
import type { SubjectNeeds } from '../subjectNeeds';
import { RangeBar } from './RangeBar';

const describePoint = (label: string, percent: number, grade: GradeBoundary) => ({ label, marks: formatMarks(percent), grade: grade.gradeLetter });

/** From the marks already safe to the highest total still possible, with the grade at each point. */
export function ScoreRange({ needs: { expected, secured, possible, options } }: { needs: SubjectNeeds }) {
  const points = [
    describePoint('Safe Now', secured, options[0].grade),
    expected ? describePoint('Heading For', expected.percent, expected.grade) : { label: 'Heading For', marks: '–', grade: '' },
    describePoint('At Best', possible, options[options.length - 1].grade),
  ];

  return (
    <Card style={styles.card}>
      <RangeBar expected={expected?.percent ?? null} possible={possible} accessibilityLabel="Expected marks out of 100" />
      <View style={styles.points}>
        {points.map(({ label, marks, grade }) => (
          <View key={label} accessible accessibilityLabel={`${label}: ${marks === '–' ? 'No Marks Yet' : `${marks}, grade ${grade}`}`} style={styles.point}>
            <Text variant="stat" tabular>
              {[marks, grade].filter(Boolean).join(' ')}
            </Text>
            <Text variant="small" tone="secondary">
              {label}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg, paddingTop: spacing.xl },
  points: { flexDirection: 'row', gap: spacing.md },
  point: { flex: 1, minWidth: 0 },
});
