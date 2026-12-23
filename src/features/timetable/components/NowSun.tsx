import React from 'react';
import Svg, { Circle } from 'react-native-svg';
import { useLayout } from '@/hooks/useLayout';
import { useTheme } from '@/theme';

/** The sun that marks the current time. */
export function NowSun({ size }: { size: number }) {
  const { colors } = useTheme();
  // Its rim is cut out of what is behind it: a card on laptops, the page on phones.
  const { isWide } = useLayout();
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36" aria-hidden>
      <Circle cx={18} cy={18} r={17} fill={colors.sun} opacity={0.35} />
      <Circle cx={18} cy={18} r={11} fill={colors.sun} stroke={isWide ? colors.surface : colors.bg} strokeWidth={3} />
    </Svg>
  );
}
