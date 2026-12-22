import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme';
import { getIconDrawing } from './iconPaths';

export type IconName = keyof typeof Ionicons.glyphMap;

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

/** Decorative by default. The control that holds an icon carries the label. */
export function Icon({ name, size = 22, color }: IconProps) {
  const { colors } = useTheme();
  const tint = color ?? colors.textSecondary;
  const drawing = getIconDrawing(name);

  // Subject icons come from a larger set than the app draws itself.
  if (!drawing) return <Ionicons name={name} size={size} color={tint} aria-hidden />;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <Path d={drawing.path} stroke={tint} strokeWidth={drawing.strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
