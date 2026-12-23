import React from 'react';
import { StyleSheet } from 'react-native';
import { Section, StatRow, Text } from '@/components/ui';
import { layout } from '@/theme';
import type { SgpaEffect } from '../sgpaEffect';
import { formatMarks } from '@/lib/assessments';

interface SgpaEffectSectionProps {
  effect: SgpaEffect | null;
  /** Expected marks out of 100. */
  expected: number;
}

/** What this subject means for the whole semester. */
export function SgpaEffectSection({ effect, expected }: SgpaEffectSectionProps) {
  if (!effect) {
    return (
      <Section title="Effect on your SGPA">
        <Text tone="secondary" style={styles.note}>
          This subject has no credits, so it doesn&apos;t change your SGPA.
        </Text>
      </Section>
    );
  }
  const { adds, most, oneGradeLower } = effect;
  const lost = most - adds;
  return (
    <Section
      title="Effect on your SGPA"
      footnote={lost > 0 ? `You're ${formatMarks(100 - expected)} marks and ${lost.toFixed(2)} SGPA short of the most this subject can give.` : 'This subject gives you all it can.'}
    >
      <StatRow
        stats={[
          { label: 'It adds', value: adds.toFixed(2) },
          { label: 'At most', value: most.toFixed(2) },
          { label: 'One grade lower', value: oneGradeLower === null ? '–' : `−${oneGradeLower.toFixed(2)}` },
        ]}
      />
    </Section>
  );
}

const styles = StyleSheet.create({
  note: { paddingHorizontal: layout.gutter - layout.cardGutter },
});
