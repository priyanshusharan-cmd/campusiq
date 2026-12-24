import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { spacing, useTheme } from '@/theme';
import { getBarKey } from '../barKey';
import type { SubjectNeeds } from '../subjectNeeds';
import { BarMarker, getGainColor } from './RangeBar';

/** What the circle and the colours on the bars stand for. */
export function BarKey({ needs }: { needs: readonly SubjectNeeds[] }) {
  const { colors } = useTheme();
  const swatches = { expected: colors.sun, gain: getGainColor(colors), lost: colors.track };

  return (
    <View style={styles.key}>
      {getBarKey(needs).map(({ part, label }) => (
        <View key={part} style={styles.item}>
          {part === 'marker' ? <BarMarker /> : <View style={[styles.swatch, { backgroundColor: swatches[part] }]} />}
          <Text variant="small" tone="secondary">
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  key: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg, rowGap: spacing.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 24, height: 10, borderRadius: 5 },
});
