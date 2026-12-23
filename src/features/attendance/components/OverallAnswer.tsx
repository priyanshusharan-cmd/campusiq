import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import type { OverallAttendance } from '@/lib/subjectAttendance';
import { layout, spacing } from '@/theme';
import { describeOverall } from '../overview';
import { formatPercent } from '@/lib/percent';

/** The overall percentage with two short lines beside it. There is no number until a class has been counted. */
export function OverallAnswer({ overall }: { overall: OverallAttendance }) {
  const { isWide } = useLayout();
  const { title, detail } = describeOverall(overall);
  return (
    <View style={[styles.answer, isWide ? null : styles.inset]}>
      {overall.total > 0 ? (
        <Text variant="figure" tabular>
          {formatPercent(overall.percentage, overall.target)}
        </Text>
      ) : null}
      <View style={styles.words}>
        <Text variant="bodySemiBold">{title}</Text>
        <Text variant="small" tone="secondary">
          {detail}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  answer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: spacing.xs },
  /** Lines the number up with the screen title. */
  inset: { paddingHorizontal: layout.gutter - layout.cardGutter },
  words: { flex: 1, minWidth: 160 },
});
