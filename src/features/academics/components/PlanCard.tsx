import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SegmentedControl, type SegmentOption } from '@/components/form';
import { RowGroup, Section, Stepper, Text } from '@/components/ui';
import { spacing, useTheme } from '@/theme';
import { describeGoal, describeLostTarget } from '../gradeWords';
import type { TargetPlan } from '../hooks/useTargetPlan';
import { LOWEST_TARGET, TARGET_STEP, type PlanStyle } from '../semesterPlan';
import { GradeLine } from './GradeLine';

const STYLES: readonly SegmentOption<PlanStyle>[] = [
  { value: 'even', label: 'Spread Evenly' },
  { value: 'fewest', label: 'Easiest Way' },
];

/** What the chosen way of planning asks of the student. */
const STYLE_DETAILS: Record<PlanStyle, string> = {
  even: 'Score about the same share of the remaining marks in every subject.',
  fewest: 'Score the fewest marks in total. Some subjects need more, others only a pass.',
};

interface PlanCardProps {
  targetPlan: TargetPlan;
  onOpenSubject: (id: string) => void;
}

/** An SGPA to aim for, how to spread the work, and the marks each subject then needs. */
export function PlanCard({ targetPlan, onOpenSubject }: PlanCardProps) {
  const { colors } = useTheme();
  const { target, setTarget, style, setStyle, limit, plan } = targetPlan;
  const openSubjects = plan.goals.filter(({ needs }) => needs.open > 0);
  const onlyFinalsLeft = openSubjects.length > 0 && openSubjects.every(({ needs }) => needs.lastTest !== null);

  return (
    <Section title={onlyFinalsLeft ? 'What You Need in the Finals' : 'What You Still Need'} footnote={describeLostTarget(targetPlan)}>
      <RowGroup>
        <View key="target" style={styles.target}>
          <Text variant="small" tone="secondary">
            Choose the SGPA you want. Each subject then shows the marks it still needs.
          </Text>
          <View style={styles.sgpa}>
            <Text variant="bodySemiBold" style={styles.label}>
              Target SGPA
            </Text>
            <Stepper label="target SGPA" value={target} onChange={setTarget} min={Math.min(LOWEST_TARGET, limit)} max={limit} step={TARGET_STEP} format={(value) => value.toFixed(1)} />
          </View>
          <SegmentedControl options={STYLES} value={style} onChange={setStyle} accessibilityLabel="How to spread the work" />
          <Text variant="small" tone="secondary" accessibilityLiveRegion="polite">
            {STYLE_DETAILS[style]}
          </Text>
        </View>
        {plan.goals.map(({ needs, goal }) => {
          const { subject } = needs;
          const grade = describeGoal(needs, goal);
          return (
            <Pressable
              key={subject.id}
              accessibilityRole="button"
              accessibilityLabel={`${subject.name}, ${grade.text} ${grade.letter}`}
              accessibilityHint="Opens its marks"
              onPress={() => onOpenSubject(subject.id)}
              style={({ pressed }) => [styles.row, pressed ? { backgroundColor: colors.surfacePressed } : null]}
            >
              <GradeLine name={subject.name} grade={grade} />
            </Pressable>
          );
        })}
      </RowGroup>
    </Section>
  );
}

const styles = StyleSheet.create({
  target: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.lg },
  sgpa: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  label: { flex: 1 },
  row: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
