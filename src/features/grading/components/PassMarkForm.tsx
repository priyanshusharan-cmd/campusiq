import React from 'react';
import { StyleSheet } from 'react-native';
import { NumberField } from '@/components/form';
import { Card, IconButton, Section } from '@/components/ui';
import { spacing } from '@/theme';
import { getLowestPass, type ScaleRow } from '../gradeScale';

const TOP_MARK = 100;

interface PassMarkFormProps {
  passMark: number | undefined;
  scale: readonly ScaleRow[];
  onChange: (passMark: number | undefined) => void;
  showProblems: boolean;
}

function describePassMark(passMark: number | undefined, scale: readonly ScaleRow[]): string {
  const rule = `A course below ${passMark === undefined ? 'this mark' : `${passMark} marks`} counts as a backlog.`;
  const lowestPass = getLowestPass(scale);
  const differs = lowestPass?.minMarks !== undefined && passMark !== undefined && lowestPass.minMarks !== passMark;
  return differs ? `${rule} Your lowest passing grade, ${lowestPass.letter}, starts at ${lowestPass.minMarks}. In most colleges the two are the same.` : rule;
}

/** The marks below which a course is a backlog. */
export function PassMarkForm({ passMark, scale, onChange, showProblems }: PassMarkFormProps) {
  const current = passMark ?? 0;
  return (
    <Section footnote={describePassMark(passMark, scale)}>
      <Card style={styles.card}>
        <IconButton icon="remove" label="Lower the Pass Mark" variant="filled" disabled={current <= 0} onPress={() => onChange(current - 1)} style={styles.button} />
        <NumberField
          label="Marks Needed to Pass"
          required
          suffix="of 100"
          value={passMark}
          onChange={onChange}
          max={TOP_MARK}
          selectTextOnFocus
          containerStyle={styles.field}
          error={showProblems && passMark === undefined ? 'Enter the pass mark.' : undefined}
        />
        <IconButton icon="add" label="Raise the Pass Mark" variant="filled" disabled={current >= TOP_MARK} onPress={() => onChange(current + 1)} style={styles.button} />
      </Card>
    </Section>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  field: { flex: 1 },
  /** Level with the field, under its label. */
  button: { marginTop: 28 },
});
