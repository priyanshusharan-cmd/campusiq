import React from 'react';
import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';
import { maxFontScale, tabularNumbers, useTheme, type TextVariant, type ThemeColors } from '@/theme';

type Tone = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'danger' | 'success' | 'warning' | 'inherit';

const toneColor: Record<Exclude<Tone, 'inherit'>, keyof ThemeColors> = {
  primary: 'textPrimary',
  secondary: 'textSecondary',
  tertiary: 'textTertiary',
  accent: 'primary',
  danger: 'danger',
  success: 'success',
  warning: 'warning',
};

export interface TextProps extends NativeTextProps {
  variant?: TextVariant;
  tone?: Tone;
  /** Overrides the tone, for text on artwork or solid colour. */
  color?: string;
  align?: 'left' | 'center' | 'right';
  /** Same-width digits, for numbers that sit in columns or change in place. */
  tabular?: boolean;
  /** Marks a heading for screen readers. */
  heading?: boolean;
}

export function Text({ variant = 'body', tone = 'primary', color, align, tabular, heading, style, ...rest }: TextProps) {
  const { colors, textStyles } = useTheme();
  const resolved = color ?? (tone === 'inherit' ? undefined : colors[toneColor[tone]]);

  return (
    <NativeText
      maxFontSizeMultiplier={maxFontScale}
      accessibilityRole={heading ? 'header' : undefined}
      style={[textStyles[variant], resolved ? { color: resolved } : null, align ? { textAlign: align } : null, tabular ? tabularNumbers : null, style]}
      {...rest}
    />
  );
}
