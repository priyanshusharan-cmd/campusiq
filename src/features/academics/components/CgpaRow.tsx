import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Icon, Text } from '@/components/ui';
import { countOf } from '@/features/subjects/subjectData';
import { useAcademicStore } from '@/stores';
import { spacing, useTheme } from '@/theme';
import { getSemesterResult } from '@/lib/semesterResults';

/** The CGPA so far. Opens every semester behind it. */
export function CgpaRow({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  const semesters = useAcademicStore((s) => s.semesters);
  const gradeEntries = useAcademicStore((s) => s.gradeEntries);
  const cgpa = useAcademicStore((s) => s.getCGPA());
  const count = useMemo(() => semesters.filter((semester) => getSemesterResult(semester, gradeEntries)).length, [gradeEntries, semesters]);
  const title = count > 0 ? `CGPA after ${countOf(count, 'semester')}` : 'Add earlier semesters';

  return (
    <Card onPress={onPress} padding={0} accessibilityLabel={count > 0 ? `${title}, ${cgpa.toFixed(2)}` : title}>
      <View style={styles.row}>
        <Text variant="bodySemiBold" style={styles.title}>
          {title}
        </Text>
        {count > 0 ? (
          <Text variant="stat" tabular>
            {cgpa.toFixed(2)}
          </Text>
        ) : null}
        <Icon name="chevron-forward" size={18} color={colors.textTertiary} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 54, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  title: { flex: 1 },
});
