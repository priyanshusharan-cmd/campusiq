import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';

interface MeterProps {
  /** 0 to 100. */
  value: number;
  /** Draws a tick at the target. */
  target?: number;
  /** Extra reach beyond the value, such as marks still to be won. */
  potential?: number;
  /** Bar colour. Defaults to sun above target and rain below it. */
  color?: string;
  height?: number;
  accessibilityLabel: string;
}

const clamp = (value: number) => Math.max(0, Math.min(100, value));

export function Meter({ value, target, potential, color, height = 8, accessibilityLabel }: MeterProps) {
  const { colors } = useTheme();
  const belowTarget = target !== undefined && value < target;
  const fill = color ?? (belowTarget ? colors.rain : colors.sun);
  const rounded = { height, borderRadius: height / 2 };

  return (
    <View
      accessible
      role="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamp(value)) }}
      style={[rounded, { backgroundColor: colors.track }]}
    >
      {potential !== undefined ? <View style={[styles.fill, rounded, { width: `${clamp(potential)}%`, backgroundColor: colors.cloud, opacity: 0.55 }]} /> : null}
      <View style={[styles.fill, rounded, { width: `${clamp(value)}%`, backgroundColor: fill }]} />
      {target !== undefined ? <View style={[styles.tick, { left: `${clamp(target)}%`, height: height + 6, backgroundColor: colors.textPrimary }]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', left: 0, top: 0 },
  tick: { position: 'absolute', top: -3, width: 2.5, marginLeft: -1.25, borderRadius: 2 },
});
