import React from 'react';
import { ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useLayout } from '@/hooks/useLayout';
import { MIN_TOUCH, useTheme, type ThemeColors } from '@/theme';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  /** Fills the width it is given. Otherwise the button hugs its label. */
  block?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

/** On the smallest phones a small button gives up some padding, to stay beside its title. */
const NARROW = 360;

const heights: Record<ButtonSize, number> = { sm: 40, md: 48, lg: 52 };

const palette: Record<ButtonVariant, { background: keyof ThemeColors | null; text: keyof ThemeColors }> = {
  primary: { background: 'primary', text: 'onPrimary' },
  secondary: { background: 'primarySoft', text: 'onPrimarySoft' },
  /** Text alone. Only for the other choices under the main button of an empty screen. */
  quiet: { background: null, text: 'primary' },
  danger: { background: 'dangerSoft', text: 'danger' },
};

export function Button({ label, onPress, variant = 'primary', size = 'md', icon, disabled = false, loading = false, block = false, accessibilityHint, style }: ButtonProps) {
  const { colors } = useTheme();
  const { width } = useLayout();
  const inactive = disabled || loading;
  const { background, text } = palette[variant];
  const textColor = disabled ? colors.textTertiary : colors[text];
  const backgroundColor = disabled ? colors.surfaceMuted : background ? colors[background] : 'transparent';
  const height = heights[size];

  return (
    <PressableScale
      onPress={onPress}
      disabled={inactive}
      hitSlop={Math.max(0, (MIN_TOUCH - height) / 2)}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      aria-disabled={inactive} aria-busy={loading}
      style={[styles.button, { minHeight: height, paddingHorizontal: size === 'sm' ? (width < NARROW ? 12 : 16) : 20, backgroundColor }, block ? styles.block : styles.hug, style]}
    >
      {loading ? <ActivityIndicator size="small" color={textColor} /> : icon ? <Icon name={icon} size={size === 'sm' ? 17 : 20} color={textColor} /> : null}
      <Text variant={size === 'sm' ? 'buttonSmall' : 'button'} color={textColor} align="center" style={styles.label}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, paddingVertical: 6 },
  block: { alignSelf: 'stretch' },
  hug: { alignSelf: 'flex-start' },
  label: { flexShrink: 1 },
});
