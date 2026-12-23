import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, spacing, useTheme } from '@/theme';
import { PressableScale } from './PressableScale';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Rows bring their own padding, so row groups use 0. With 0, `style` may set it instead. */
  padding?: number;
  style?: StyleProp<ViewStyle>;
}

/** A flat rounded surface. Never put a card inside a card. */
export function Card({ children, onPress, accessibilityLabel, padding = spacing.lg, style }: CardProps) {
  const { colors } = useTheme();
  const cardStyle = [styles.card, { backgroundColor: colors.surface }, padding > 0 ? { padding } : null, style];

  return onPress ? (
    <PressableScale onPress={onPress} accessibilityLabel={accessibilityLabel} style={cardStyle}>
      {children}
    </PressableScale>
  ) : (
    <View style={cardStyle}>{children}</View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, borderCurve: 'continuous', overflow: 'hidden' },
});
