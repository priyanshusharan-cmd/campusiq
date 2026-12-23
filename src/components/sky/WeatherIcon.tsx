import React from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import type { Weather } from '@/lib/forecast';
import { useTheme } from '@/theme';

/** Darker than the disc, so the sun holds up on white and pale blue. */
const SUN_RAYS = '#F2A900';

const RAYS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i * Math.PI) / 4;
  const point = (r: number) => `${(24 + r * Math.cos(angle)).toFixed(1)} ${(24 + r * Math.sin(angle)).toFixed(1)}`;
  return `M${point(16)}L${point(20.5)}`;
}).join('');

const Cloud = ({ fill, transform }: { fill: string; transform: string }) => (
  <G fill={fill} transform={transform}>
    <Circle cx={22} cy={26} r={16} />
    <Circle cx={44} cy={18} r={20} />
    <Circle cx={68} cy={26} r={15} />
    <Rect x={8} y={24} width={74} height={18} rx={9} />
  </G>
);

const LABELS: Record<Weather, string> = {
  clear: 'Clear: safe to miss a class',
  cloudy: 'Cloudy: few misses left',
  rain: 'Rain: below target',
  unknown: 'No classes yet',
};

interface WeatherIconProps {
  weather: Weather;
  size?: number;
  /** Leave out when text beside the icon already says the same thing. */
  announced?: boolean;
}

/** Sun, cloud or rain for an attendance outlook. Text next to it always carries the meaning too. */
export const WeatherIcon = React.memo(function WeatherIcon({ weather, size = 36, announced = false }: WeatherIconProps) {
  const { colors } = useTheme();
  const a11y = announced ? ({ role: 'img', 'aria-label': LABELS[weather] } as const) : ({ 'aria-hidden': true } as const);

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" {...a11y}>
      {weather === 'clear' ? (
        <>
          <Path d={RAYS} stroke={SUN_RAYS} strokeWidth={3.6} strokeLinecap="round" />
          <Circle cx={24} cy={24} r={11} fill={colors.sun} />
        </>
      ) : null}
      {weather === 'cloudy' ? (
        <>
          <Circle cx={18} cy={18} r={9.5} fill={colors.sun} />
          <Cloud fill={colors.cloud} transform="translate(9 14) scale(.44)" />
        </>
      ) : null}
      {weather === 'rain' ? (
        <>
          <Cloud fill={colors.rain} transform="translate(4 5) scale(.48)" />
          <Path d="M16 32l-3 8M25 32l-3 8M34 32l-3 8" stroke={colors.rainDrop} strokeWidth={3.6} strokeLinecap="round" />
        </>
      ) : null}
      {weather === 'unknown' ? (
        <>
          <Path d="M10 32a14 14 0 0 1 28 0" fill={colors.track} />
          <Path d="M6 34h36" stroke={colors.textTertiary} strokeWidth={3.6} strokeLinecap="round" />
        </>
      ) : null}
    </Svg>
  );
});
