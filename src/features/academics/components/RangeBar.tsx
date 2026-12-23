import React from 'react';
import { StyleSheet, View } from 'react-native';
import { mix, useTheme } from '@/theme';

interface RangeBarProps {
  /** Expected marks out of 100. Null before the first mark. */
  expected: number | null;
  /** The most that is still possible, out of 100. */
  possible: number;
  accessibilityLabel: string;
}

const HEIGHT = 10;
const MARKER = 18;

const clamp = (value: number) => Math.max(0, Math.min(100, value));

/** Where a subject is heading, on the way to the most it can still reach. */
export function RangeBar({ expected, possible, accessibilityLabel }: RangeBarProps) {
  const { colors } = useTheme();
  const gain = mix(colors.surface, colors.rainDrop, 0.32);

  return (
    <View
      accessible
      role="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.floor(clamp(expected ?? 0)) }}
      style={[styles.track, { backgroundColor: colors.track }]}
    >
      <View style={[styles.fill, { width: `${clamp(possible)}%`, backgroundColor: gain }]} />
      {expected === null ? null : (
        <>
          <View style={[styles.fill, { width: `${clamp(expected)}%`, backgroundColor: colors.sun }]} />
          <View style={[styles.marker, { left: `${clamp(expected)}%`, backgroundColor: colors.surface, borderColor: colors.textPrimary }]} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: HEIGHT, borderRadius: HEIGHT / 2 },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: HEIGHT / 2 },
  marker: { position: 'absolute', top: (HEIGHT - MARKER) / 2, width: MARKER, height: MARKER, marginLeft: -MARKER / 2, borderRadius: MARKER / 2, borderWidth: 4 },
});
