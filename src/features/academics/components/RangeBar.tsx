import React from 'react';
import { StyleSheet, View } from 'react-native';
import { mix, useTheme, type ThemeColors } from '@/theme';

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

/** What a subject could still gain. */
export const getGainColor = (colors: ThemeColors): string => mix(colors.surface, colors.rainDrop, 0.32);

/** The circle that shows where a subject is heading. */
export function BarMarker() {
  const { colors } = useTheme();
  return <View style={[styles.marker, { backgroundColor: colors.surface, borderColor: colors.textPrimary }]} />;
}

/** Where a subject is heading, on the way to the most it can still reach. */
export function RangeBar({ expected, possible, accessibilityLabel }: RangeBarProps) {
  const { colors } = useTheme();

  return (
    <View
      accessible
      role="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.floor(clamp(expected ?? 0)) }}
      style={[styles.track, { backgroundColor: colors.track }]}
    >
      <View style={[styles.fill, { width: `${clamp(possible)}%`, backgroundColor: getGainColor(colors) }]} />
      {expected === null ? null : (
        <>
          <View style={[styles.fill, { width: `${clamp(expected)}%`, backgroundColor: colors.sun }]} />
          <View style={[styles.onBar, { left: `${clamp(expected)}%` }]}>
            <BarMarker />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: HEIGHT, borderRadius: HEIGHT / 2 },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: HEIGHT / 2 },
  onBar: { position: 'absolute', top: (HEIGHT - MARKER) / 2, marginLeft: -MARKER / 2 },
  marker: { width: MARKER, height: MARKER, borderRadius: MARKER / 2, borderWidth: 4 },
});
