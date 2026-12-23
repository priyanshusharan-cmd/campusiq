import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { formatPercent } from '@/lib/percent';
import type { OverallAttendance } from '@/lib/subjectAttendance';
import type { AttendanceStatus } from '@/types';

interface DaySummaryProps {
  /** The mark of each of today's classes, undefined when nobody marked it. */
  statuses: readonly (AttendanceStatus | undefined)[];
  overall: OverallAttendance;
}

function describeOverall({ percentage, target, total }: OverallAttendance): string {
  if (total === 0) return 'Your attendance appears here once classes are counted.';
  const side = percentage >= target ? 'above' : 'below';
  return `You are at ${formatPercent(percentage, target)} overall, ${side} your ${target}% target.`;
}

/** How the day went, once the last class is over. */
export function DaySummary({ statuses, overall }: DaySummaryProps) {
  const held = statuses.filter((status) => status !== 'cancelled' && status !== 'holiday');
  // Unmarked classes count as attended, the same way the totals do.
  const attended = held.filter((status) => status !== 'absent').length;
  const title = held.length === 0 ? 'No classes were held today' : attended === held.length ? 'You went to every class' : `You went to ${attended} of ${held.length} classes`;

  return (
    <View style={styles.summary}>
      <Text variant="h2" heading>
        {title}
      </Text>
      <Text tone="secondary">{describeOverall(overall)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: 2 },
});
