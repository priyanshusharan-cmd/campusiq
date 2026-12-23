import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Section, Stepper, Text } from '@/components/ui';
import { calcCGPA } from '@/lib/gradeUtils';
import { useSettingsStore } from '@/stores';
import { layout, spacing } from '@/theme';
import { planCgpa, suggestCgpaTarget, type CgpaPlan } from '../cgpaPlan';
import type { SemesterOutlook } from '../hooks/useSemesterOutlook';
import { getTargetLimit } from '../semesterPlan';
import type { SemesterSummary } from '@/lib/semesterResults';

const LOWEST_CGPA = 4;

function describeCgpaPlan({ status, requiredSgpa, highestCgpa }: CgpaPlan, target: number, best: number): string {
  const goal = target.toFixed(1);
  if (status === 'safe') return `Your CGPA stays at ${goal} or above whatever you score this semester.`;
  if (status === 'reachable') return `You need an SGPA of ${requiredSgpa.toFixed(2)} this semester. The best still possible is ${best.toFixed(2)}.`;
  return `Not possible this semester. Even with an SGPA of ${best.toFixed(2)}, the best still possible, your CGPA would be ${highestCgpa.toFixed(2)}.`;
}

interface CgpaPlannerProps {
  semesters: readonly SemesterSummary[];
  outlook: SemesterOutlook;
  /** Makes an SGPA the target of this semester's plan. */
  onPlan: (sgpa: number) => void;
}

/** From a CGPA the student wants to the SGPA this semester has to bring. */
export function CgpaPlanner({ semesters, outlook, onPlan }: CgpaPlannerProps) {
  const savedTarget = useSettingsStore((s) => s.targetCGPA);
  const setTarget = useSettingsStore((s) => s.setTargetCGPA);
  const { projection, subjects, isFinished } = outlook;
  const results = semesters.flatMap(({ isCurrent, result }) => (result && !isCurrent ? [result] : []));
  const credits = subjects.reduce((sum, subject) => sum + subject.credits, 0);
  const { best } = projection;

  if (isFinished) return null;
  if (results.length === 0 || best === null) {
    return (
      <Section title="CGPA I want">
        <Text tone="secondary" style={styles.hint}>
          {results.length === 0 ? 'Add the result of an earlier semester to see what this one has to bring.' : 'Add your subjects and their credits for this semester to see what it has to bring.'}
        </Text>
      </Section>
    );
  }

  const target = savedTarget >= LOWEST_CGPA ? savedTarget : suggestCgpaTarget(calcCGPA(results));
  const plan = planCgpa({ results, credits, target, bestSgpa: best });
  // Rounded up to a step of the target, so reaching it is always enough.
  const sgpaTarget = Math.min(Math.ceil(plan.requiredSgpa * 10 - 1e-9) / 10, getTargetLimit(best));

  return (
    <Section title="CGPA I want">
      <Card style={styles.card}>
        <View style={styles.target}>
          <Text variant="bodySemiBold" style={styles.label}>
            After this semester
          </Text>
          <Stepper label="target CGPA" value={target} onChange={setTarget} min={LOWEST_CGPA} max={10} step={0.1} format={(value) => value.toFixed(1)} />
        </View>
        <Text tone="secondary" accessibilityLiveRegion="polite">
          {describeCgpaPlan(plan, target, best)}
        </Text>
        {plan.status === 'reachable' ? <Button label={`Plan for ${sgpaTarget.toFixed(1)} this semester`} variant="secondary" onPress={() => onPlan(sgpaTarget)} /> : null}
      </Card>
    </Section>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  target: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.md },
  label: { flex: 1, minWidth: 100 },
  hint: { paddingHorizontal: layout.gutter - layout.cardGutter },
});
