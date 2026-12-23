import React from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton, Text } from '@/components/ui';
import { spacing } from '@/theme';
import type { GradeScheme } from '@/types';
import { describeCourse, getResultGrade } from '../resultGrade';
import type { ResultRow } from '@/lib/semesterResults';
import { MarkInput } from './MarkInput';

interface ScorecardRowProps {
  row: ResultRow;
  scheme: GradeScheme;
  passingMarks: number;
  problem?: string;
  onChangeMarks: (marks: number | undefined) => void;
  onEdit: () => void;
}

/** One course: type its marks, read its grade. */
export function ScorecardRow({ row, scheme, passingMarks, problem, onChangeMarks, onEdit }: ScorecardRowProps) {
  const grade = getResultGrade(row, scheme, passingMarks);
  const isBacklog = grade?.isBacklog ?? false;

  return (
    <View style={styles.row}>
      <View style={styles.names}>
        <Text variant="bodySemiBold">{row.name || 'Unnamed subject'}</Text>
        <Text variant="small" tone={problem || isBacklog ? 'danger' : 'secondary'}>
          {problem ?? [describeCourse(row), isBacklog ? 'backlog' : null].filter(Boolean).join(', ')}
        </Text>
      </View>
      <MarkInput
        label={`${row.name} marks, out of 100`}
        value={row.totalMarks === '' ? undefined : Number(row.totalMarks)}
        onChange={onChangeMarks}
        placeholder="–"
        hasProblem={problem !== undefined}
      />
      <Text variant="stat" align="center" accessibilityLabel={grade ? `Grade ${grade.letter}, ${grade.points} points` : 'No grade yet'} accessibilityLiveRegion="polite" style={styles.letter}>
        {grade?.letter ?? '–'}
      </Text>
      <IconButton icon="ellipsis-horizontal" label={`More for ${row.name}`} onPress={onEdit} style={styles.more} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 68, paddingLeft: spacing.lg, paddingRight: spacing.xs, paddingVertical: spacing.sm },
  names: { flex: 1, minWidth: 0 },
  letter: { minWidth: 34 },
  more: { marginLeft: -spacing.sm },
});
