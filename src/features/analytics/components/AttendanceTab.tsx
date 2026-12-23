import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Section } from '@/components/ui';
import { OverallAnswer } from '@/features/attendance/components/OverallAnswer';
import type { Analytics } from '../hooks/useAnalytics';
import { AttendanceBars, describeTargetLine } from './AttendanceBars';

function describeUnmarked(count: number): string {
  if (count === 0) return '';
  return count === 1 ? ' 1 class you never marked counts as attended.' : ` ${count} classes you never marked count as attended.`;
}

/** Attendance in full: attended, missed and what is left to miss, by subject. */
export function AttendanceTab({ analytics: { overall, attendance } }: { analytics: Analytics }) {
  return (
    <View style={styles.answer}>
      <OverallAnswer overall={overall} />
      <Section footnote={`${describeTargetLine(attendance)}${describeUnmarked(overall.assumed)}`}>
        <AttendanceBars attendance={attendance} isDetailed />
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  answer: { gap: 14 },
});
