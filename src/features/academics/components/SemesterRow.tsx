import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { IconButton, Text } from '@/components/ui';
import { getGPALabel } from '@/lib/gradeUtils';
import { isScorecardComplete } from '@/lib/scorecardRows';
import { spacing, useTheme } from '@/theme';
import type { SemesterSummary } from '@/lib/semesterResults';

function describeSemester({ semester, isCurrent, result }: SemesterSummary): string {
  if (!result) return isCurrent ? 'In progress' : 'Add your result';
  const isPartial = !isScorecardComplete(semester?.sgpaSubjects ?? []);
  return [isPartial ? 'Some results missing' : getGPALabel(result.sgpa), `${result.credits} credits`, isCurrent ? 'this semester' : null].filter(Boolean).join(', ');
}

interface SemesterRowProps {
  summary: SemesterSummary;
  onOpen: () => void;
  /** Only for semesters that have a result to delete. */
  onOpenMenu?: () => void;
}

export function SemesterRow({ summary, onOpen, onOpenMenu }: SemesterRowProps) {
  const { colors } = useTheme();
  const { number, result } = summary;
  const title = `Semester ${number}`;
  const description = describeSemester(summary);

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[title, result ? `SGPA ${result.sgpa.toFixed(2)}` : null, description].filter(Boolean).join(', ')}
        accessibilityHint="Opens its scorecard"
        onPress={onOpen}
        style={({ pressed }) => [styles.main, pressed ? { backgroundColor: colors.surfacePressed } : null]}
      >
        <View style={styles.names}>
          <Text variant="bodySemiBold">{title}</Text>
          <Text variant="small" tone={result || summary.isCurrent ? 'secondary' : 'accent'}>
            {description}
          </Text>
        </View>
        <Text variant="stat" tabular tone={result ? 'primary' : 'tertiary'}>
          {result?.sgpa.toFixed(2) ?? '–'}
        </Text>
      </Pressable>
      {onOpenMenu ? <IconButton icon="ellipsis-horizontal" label={`More for ${title}`} onPress={onOpenMenu} /> : <View style={styles.menuSpace} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing.xs },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 64, paddingLeft: spacing.lg, paddingRight: spacing.xs, paddingVertical: 10 },
  names: { flex: 1, minWidth: 0, gap: 1 },
  menuSpace: { width: 44 },
});
