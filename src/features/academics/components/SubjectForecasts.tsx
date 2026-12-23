import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card } from '@/components/ui';
import { spacing, useTheme } from '@/theme';
import { formatMarks } from '@/lib/assessments';
import { describeExpected } from '../gradeWords';
import type { SubjectNeeds } from '../subjectNeeds';
import { GradeLine } from './GradeLine';
import { RangeBar } from './RangeBar';

function describeForScreenReader(needs: SubjectNeeds): string {
  const { text, letter } = describeExpected(needs);
  const grade = needs.expected ? `, grade ${letter}` : '';
  return `${needs.subject.name}, ${text}${grade}. ${formatMarks(needs.secured)} marks so far, ${formatMarks(needs.possible)} at best.`;
}

interface SubjectForecastsProps {
  needs: readonly SubjectNeeds[];
  onOpenSubject: (id: string) => void;
}

/** Where every subject is heading, and how much is still open. */
export function SubjectForecasts({ needs, onOpenSubject }: SubjectForecastsProps) {
  const { colors } = useTheme();
  return (
    <Card padding={0}>
      <View style={styles.list}>
        {needs.map((item, index) => {
          const { subject, expected, possible } = item;
          return (
            <Pressable
              key={subject.id}
              accessibilityRole="button"
              accessibilityLabel={describeForScreenReader(item)}
              accessibilityHint="Opens its marks"
              onPress={() => onOpenSubject(subject.id)}
              style={({ pressed }) => [styles.row, index > 0 ? [styles.divider, { borderTopColor: colors.divider }] : null, pressed ? styles.pressed : null]}
            >
              <GradeLine name={subject.name} grade={describeExpected(item)} />
              <RangeBar expected={expected?.percent ?? null} possible={possible} accessibilityLabel={`${subject.name}, expected marks out of 100`} />
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  list: { paddingTop: 6, paddingBottom: spacing.sm },
  row: { gap: spacing.md, marginHorizontal: spacing.lg, paddingTop: 11, paddingBottom: 14 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
});
