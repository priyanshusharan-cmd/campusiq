import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { spacing, useTheme } from '@/theme';

/** What the dark tick on each bar stands for. The number is left out when subjects have different targets. */
export function TargetLegend({ target }: { target?: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.legend}>
      <View aria-hidden style={[styles.tick, { backgroundColor: colors.textPrimary }]} />
      <Text variant="small" tone="secondary">
        {target === undefined ? "Each subject's target" : `Your target, ${target}%`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: 10 },
  tick: { width: 2.5, height: 14, borderRadius: 2 },
});

