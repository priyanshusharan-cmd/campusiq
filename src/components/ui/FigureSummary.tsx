import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { layout, spacing } from '@/theme';

interface FigureSummaryProps {
  /** The one big number of the screen. Null while there is none, so the words stand alone. */
  value: string | null;
  title: string;
  /** What the number assumes. */
  detail: string;
}

/** The answer at the top of a screen: a number, what it is and what it rests on. */
export function FigureSummary({ value, title, detail }: FigureSummaryProps) {
  const { isWide } = useLayout();
  return (
    <View accessible accessibilityLabel={[title, value, detail].filter(Boolean).join(', ')} style={[styles.summary, isWide ? null : styles.inset]}>
      {value === null ? null : (
        <Text variant="figure" tabular style={styles.figure}>
          {value}
        </Text>
      )}
      <View style={styles.text}>
        <Text variant="bodySemiBold">{title}</Text>
        <Text variant="detail" tone="secondary">
          {detail}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: spacing.xs },
  /** Lines the number up with the screen title. */
  inset: { paddingHorizontal: layout.gutter - layout.cardGutter },
  /** Trims the line to the digits, so the card below sits as close as the title above. */
  figure: { marginVertical: -1 },
  text: { flexGrow: 1, flexShrink: 1, flexBasis: 170, gap: 2 },
});
