import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { useTheme } from '@/theme';

export type IconName = keyof typeof Ionicons.glyphMap;

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

/** Decorative by default. The control that holds an icon carries the label. */
export function Icon({ name, size = 22, color }: IconProps) {
  const { colors } = useTheme();
  return <Ionicons name={name} size={size} color={color ?? colors.textSecondary} aria-hidden />;
}
