import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { spacing, useTheme } from '@/theme';
import type { SubjectNeeds } from '../subjectNeeds';
import { BarMarker, getGainColor } from './RangeBar';

/** What the circle and the blue on the bars stand for. Leaves out what no bar shows. */
export function BarKey({ needs }: { needs: readonly SubjectNeeds[] }) {
  const { colors } = useTheme();
  const hasMarker = needs.some(({ expected }) => expected !== null);
  const hasGain = needs.some(({ open }) => open > 0);

  return (
    <View style={styles.key}>
      {hasMarker ? (
        <View style={styles.item}>
          <BarMarker />
          <Text variant="small" tone="secondary">
            {hasGain ? 'Heading for' : 'Your total'}
          </Text>
        </View>
      ) : null}
      {hasGain ? (
        <View style={styles.item}>
          <View style={[styles.swatch, { backgroundColor: getGainColor(colors) }]} />
          <Text variant="small" tone="secondary">
            Still to gain
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  key: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg, rowGap: spacing.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 24, height: 10, borderRadius: 5 },
});
