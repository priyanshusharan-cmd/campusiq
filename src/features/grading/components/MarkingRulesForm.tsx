import React from 'react';
import { StyleSheet, View } from 'react-native';
import { NumberField, SwitchRow } from '@/components/form';
import { Card, Section } from '@/components/ui';
import { spacing } from '@/theme';
import { findRuleProblems, MOST_TESTS, type MarkingRules, type RulesField } from '../markingRules';
import { RulesTotal } from './RulesTotal';

interface MarkingRulesFormProps {
  rules: MarkingRules;
  isLab: boolean;
  onChange: (rules: MarkingRules) => void;
  /** Problems stay hidden until the student tries to save. */
  showProblems: boolean;
}

/** How one kind of subject is marked: tests, assignments, lab and the final exam. */
export function MarkingRulesForm({ rules, isLab, onChange, showProblems }: MarkingRulesFormProps) {
  const problems = showProblems ? findRuleProblems(rules, isLab) : {};
  const bind = (field: RulesField) => ({
    value: rules[field],
    onChange: (value: number | undefined) => onChange({ ...rules, [field]: value }),
    error: problems[field],
    selectTextOnFocus: true,
  });

  return (
    <>
      <Section title="Tests (CIE)">
        <Card style={styles.card}>
          <View style={styles.pair}>
            <NumberField label="How Many" required min={1} max={MOST_TESTS} containerStyle={styles.half} {...bind('tests')} />
            <NumberField label="Best Ones Counted" required min={1} max={rules.tests} containerStyle={styles.half} {...bind('bestOf')} />
          </View>
          <NumberField label="Marks for Each Test" required hint="What it counts for after your college reduces it, such as 20." decimals={1} max={100} {...bind('testMarks')} />
        </Card>
      </Section>

      <Section title={isLab ? 'Assignments and Lab' : 'Assignments (AAT)'}>
        <Card padding={0}>
          <SwitchRow title="Count Assignments" value={rules.hasAssignment} onChange={(hasAssignment) => onChange({ ...rules, hasAssignment })} />
          {rules.hasAssignment || isLab ? (
            <View style={styles.underSwitch}>
              {rules.hasAssignment ? <NumberField label="Marks for Assignments" required decimals={1} max={100} {...bind('assignmentMarks')} /> : null}
              {isLab ? <NumberField label="Marks for the Lab" required decimals={1} max={100} {...bind('labMarks')} /> : null}
            </View>
          ) : null}
        </Card>
      </Section>

      <Section title="Final Exam (SEE)">
        <Card>
          <NumberField label="Marks for the Final Exam" required hint="What it counts for, such as 50, even if the paper is out of 100." decimals={1} max={100} {...bind('examMarks')} />
        </Card>
      </Section>

      <RulesTotal rules={rules} isLab={isLab} />
    </>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  pair: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  half: { flex: 1 },
  underSwitch: { gap: spacing.lg, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
});
