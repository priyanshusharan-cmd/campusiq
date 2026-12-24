import React from 'react';
import { StyleSheet, View } from 'react-native';
import { RowGroup, Section, Text } from '@/components/ui';
import { spacing } from '@/theme';
import type { GradeScheme } from '@/types';
import { formatMarks } from '@/lib/assessments';
import type { SubjectNeeds } from '../subjectNeeds';

interface GradeNeedsProps {
  needs: SubjectNeeds;
  scheme: GradeScheme;
}

/** What every passing grade takes in the marks that are left, highest grade first. */
export function GradeNeeds({ needs: { options, open, lastTest }, scheme }: GradeNeedsProps) {
  const highest = options[options.length - 1].grade.gradePoints;
  const outOfReach = scheme.boundaries.filter(({ gradePoints }) => gradePoints > highest).map((grade) => ({ grade, text: 'Out of reach' }));
  const withinReach = options.map(({ grade, needed }) => ({ grade, text: needed === 0 ? 'Already safe' : `${formatMarks(needed)} of ${formatMarks(open)}` }));
  const rows = [...outOfReach, ...withinReach].filter(({ grade }) => grade.gradePoints > 0).sort((a, b) => b.grade.gradePoints - a.grade.gradePoints);

  return (
    <Section title="What Each Grade Needs" footnote={lastTest ? `Marks in ${lastTest}.` : 'Marks in everything that is left, together.'}>
      <RowGroup>
        {rows.map(({ grade, text }) => (
          <View key={grade.id} accessible style={styles.row}>
            <Text variant="bodySemiBold" style={styles.letter}>
              {grade.gradeLetter}
            </Text>
            <Text tone="secondary" tabular>
              {text}
            </Text>
          </View>
        ))}
      </RowGroup>
    </Section>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 46, gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  letter: { flex: 1 },
});
