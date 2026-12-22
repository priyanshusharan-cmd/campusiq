import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme, type ThemeColors } from '@/theme';
import { Text } from './Text';

type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

const palette: Record<BadgeTone, readonly [background: keyof ThemeColors, text: keyof ThemeColors]> = {
  neutral: ['surfaceMuted', 'textSecondary'],
  accent: ['primarySoft', 'onPrimarySoft'],
  success: ['successSoft', 'success'],
  warning: ['warningSoft', 'warning'],
  danger: ['dangerSoft', 'danger'],
};

/** A short status word. Not pressable: use a Chip for choices. */
export function Badge({ label, tone = 'neutral' }: { label: string; tone?: BadgeTone }) {
  const { colors } = useTheme();
  const [background, text] = palette[tone];
  return (
    <View style={[styles.badge, { backgroundColor: colors[background] }]}>
      <Text variant="smallSemiBold" color={colors[text]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
});
