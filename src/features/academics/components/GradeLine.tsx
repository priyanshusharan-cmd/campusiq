import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { spacing } from '@/theme';
import type { GradeText } from '../gradeWords';

/** A subject's name with its grade at the end of the line: "Data Structures … heading for 86 A". */
export function GradeLine({ name, grade: { text, letter, isProblem } }: { name: string; grade: GradeText }) {
  return (
    <View style={styles.line}>
      <Text variant="bodySemiBold" style={styles.name}>
        {name}
      </Text>
      <View style={styles.grade}>
        <Text variant="detail" tone={isProblem ? 'danger' : 'secondary'} tabular>
          {text}
        </Text>
        <Text variant="stat">{letter}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.md },
  name: { flexShrink: 1 },
  grade: { flexDirection: 'row', alignItems: 'baseline', flexShrink: 0, gap: spacing.sm },
});
