import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';
import type { GradeScheme } from '@/types';
import { describeResult } from '../resultGrade';
import type { ResultRow } from '@/lib/semesterResults';
import { GradeLine } from './GradeLine';

interface ResultRowItemProps {
  row: ResultRow;
  scheme: GradeScheme;
  passingMarks: number;
}

/** One course with its final result. */
export function ResultRowItem({ row, scheme, passingMarks }: ResultRowItemProps) {
  return (
    <View accessible style={styles.row}>
      <GradeLine name={row.name} grade={describeResult(row, scheme, passingMarks)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
