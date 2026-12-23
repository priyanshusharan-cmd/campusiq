import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { MIN_TOUCH, spacing, useTheme } from '@/theme';

/** Explains the tick on the bars, and leads to the place where the target is set. */
export function TargetLegend({ target }: { target?: number }) {
  const { colors } = useTheme();
  const router = useRouter();
  const label = target === undefined ? "Each subject's target" : `Your target, ${target}%`;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}. Change`} onPress={() => router.push('/academics/attendance-goals')} style={({ pressed }) => [styles.legend, pressed ? styles.pressed : null]}>
      <View aria-hidden style={[styles.tick, { backgroundColor: colors.textPrimary }]} />
      <Text variant="small" tone="secondary">
        {label}
      </Text>
      <Text variant="smallSemiBold" tone="accent">
        Change
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: spacing.sm, minHeight: MIN_TOUCH, paddingHorizontal: 10 },
  tick: { width: 2.5, height: 14, borderRadius: 2 },
  pressed: { opacity: 0.6 },
});
