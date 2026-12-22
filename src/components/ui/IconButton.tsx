import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { MIN_TOUCH, useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

interface IconButtonProps {
  icon: IconName;
  /** Read by screen readers. Say what pressing does, such as "Close". */
  label: string;
  onPress: () => void;
  /** `sky` stays readable on the sky scene. */
  variant?: 'plain' | 'filled' | 'sky';
  color?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({ icon, label, onPress, variant = 'plain', color, disabled = false, style }: IconButtonProps) {
  const { colors } = useTheme();
  const background = { plain: 'transparent', filled: colors.surfaceMuted, sky: 'rgba(8, 24, 60, 0.32)' }[variant];
  const iconColor = disabled ? colors.textTertiary : (color ?? (variant === 'sky' ? colors.white : colors.textPrimary));

  return (
    <PressableScale onPress={onPress} disabled={disabled} accessibilityLabel={label} accessibilityState={{ disabled }} style={[styles.button, { backgroundColor: background }, style]}>
      <Icon name={icon} size={22} color={iconColor} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
});
