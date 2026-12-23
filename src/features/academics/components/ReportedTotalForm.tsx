import React from 'react';
import { StyleSheet } from 'react-native';
import { NumberField } from '@/components/form';
import { Card, Section } from '@/components/ui';
import { spacing } from '@/theme';
import type { ReportedTotal, ScorecardProblems } from '../scorecardDraft';

interface ReportedTotalFormProps {
  title: string;
  reported: ReportedTotal;
  onChange: (reported: ReportedTotal) => void;
  problems: Pick<ScorecardProblems, 'sgpa' | 'credits'>;
}

/** The quick way to add an earlier semester. */
export function ReportedTotalForm({ title, reported, onChange, problems }: ReportedTotalFormProps) {
  return (
    <Section title={title} footnote="Enough for your CGPA. Results by subject replace it once you add them.">
      <Card style={styles.fields}>
        <NumberField label="SGPA" placeholder="Enter SGPA" value={reported.sgpa} onChange={(sgpa) => onChange({ ...reported, sgpa })} max={10} decimals={2} error={problems.sgpa} containerStyle={styles.field} />
        <NumberField label="Credits" placeholder="Enter credits" value={reported.credits} onChange={(credits) => onChange({ ...reported, credits })} max={60} decimals={1} error={problems.credits} containerStyle={styles.field} />
      </Card>
    </Section>
  );
}

const styles = StyleSheet.create({
  fields: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  field: { flex: 1 },
});
