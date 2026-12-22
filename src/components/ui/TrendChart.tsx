import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { useTheme } from '@/theme';
import { Text } from './Text';

export interface TrendPoint {
  label: string;
  value: number;
}

interface TrendChartProps {
  points: readonly TrendPoint[];
  /** Range of the vertical axis. */
  min: number;
  max: number;
  target?: { value: number; label: string };
  format: (value: number) => string;
  /** The chart in one sentence, for screen readers. */
  summary: string;
  height?: number;
}

const PAD_TOP = 22;
const PAD_BOTTOM = 26;
const PAD_SIDE = 22;
/** Axis labels closer than this would overlap. */
const LABEL_WIDTH = 46;

/** One straight-line series with direct labels. Straight, because curves suggest values between points. */
export function TrendChart({ points, min, max, target, format, summary, height = 170 }: TrendChartProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const plotWidth = Math.max(0, width - PAD_SIDE * 2);
  const x = (index: number) => PAD_SIDE + (points.length === 1 ? plotWidth / 2 : (plotWidth * index) / (points.length - 1));
  const y = (value: number) => PAD_TOP + (1 - (Math.max(min, Math.min(max, value)) - min) / (max - min)) * (height - PAD_TOP - PAD_BOTTOM);
  const labelEvery = Math.max(1, Math.ceil((points.length * LABEL_WIDTH) / Math.max(plotWidth, 1)));
  const last = points.length - 1;

  return (
    <View accessible role="img" accessibilityLabel={summary} style={{ height }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 ? (
        <>
          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            {target ? <Line x1={0} x2={width} y1={y(target.value)} y2={y(target.value)} stroke={colors.textTertiary} strokeWidth={1.5} strokeDasharray="4 5" /> : null}
            <Polyline points={points.map((point, i) => `${x(i)},${y(point.value)}`).join(' ')} fill="none" stroke={colors.primary} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
            {points.map((point, i) => (
              <Circle key={`${point.label}-${i}`} cx={x(i)} cy={y(point.value)} r={i === last ? 6 : 4} fill={i === last ? colors.primary : colors.surface} stroke={colors.primary} strokeWidth={2.5} />
            ))}
          </Svg>
          {target ? (
            <Text variant="caption" tone="secondary" style={[styles.target, { top: y(target.value) + 3 }]}>
              {target.label}
            </Text>
          ) : null}
          {points.map((point, i) => {
            const showLabel = i === last || (i % labelEvery === 0 && last - i >= labelEvery);
            const showValue = i === last || i === 0 || points.length <= 6;
            return (
              <React.Fragment key={`${point.label}-${i}`}>
                {showValue ? (
                  <Text variant="caption" tabular align="center" style={[styles.label, { left: x(i) - LABEL_WIDTH / 2, top: y(point.value) - 23 }]}>
                    {format(point.value)}
                  </Text>
                ) : null}
                {showLabel ? (
                  <Text variant="caption" tone="secondary" align="center" numberOfLines={1} style={[styles.label, { left: x(i) - LABEL_WIDTH / 2, top: height - 18 }]}>
                    {point.label}
                  </Text>
                ) : null}
              </React.Fragment>
            );
          })}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { position: 'absolute', width: LABEL_WIDTH },
  target: { position: 'absolute', left: 0 },
});
