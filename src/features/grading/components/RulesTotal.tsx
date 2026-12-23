import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon, RowGroup, Section, Text } from '@/components/ui';
import { spacing, useTheme } from '@/theme';
import { describeTotalProblem, sumRules, type MarkingRules } from '../markingRules';

/** The sum behind the rules, checked while the student types. */
export function RulesTotal({ rules, isLab }: { rules: MarkingRules; isLab: boolean }) {
  const { colors } = useTheme();
  const totals = sumRules(rules);
  const problem = describeTotalProblem(totals);
  const parts = [
    { label: `Tests, ${rules.bestOf ?? 0} × ${rules.testMarks ?? 0}`, marks: totals.tests },
    ...(rules.hasAssignment ? [{ label: 'Assignments', marks: totals.assignment }] : []),
    ...(isLab ? [{ label: 'Lab', marks: totals.lab }] : []),
    { label: 'Internal total', marks: totals.internal },
    { label: 'Final exam', marks: totals.exam },
  ];

  return (
    <Section title="How it adds up">
      <RowGroup>
        {parts.map(({ label, marks }) => (
          <View key={label} accessible style={styles.row}>
            <Text tone="secondary" style={styles.label}>
              {label}
            </Text>
            <Text tabular>{marks}</Text>
          </View>
        ))}
        <View key="total" accessible accessibilityLiveRegion="polite" style={styles.row}>
          <Icon name={problem ? 'alert-circle' : 'checkmark-circle'} size={22} color={problem ? colors.danger : colors.success} />
          <View style={styles.label}>
            <Text variant="bodySemiBold">Total</Text>
            {problem ? (
              <Text variant="small" tone="danger">
                {problem}
              </Text>
            ) : null}
          </View>
          <Text variant="stat" tabular>
            {totals.total}
          </Text>
        </View>
      </RowGroup>
    </Section>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  label: { flex: 1, minWidth: 0 },
});
