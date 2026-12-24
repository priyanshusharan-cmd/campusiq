import React, { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { useTheme } from '@/theme';
import { placeLineLabel, type Box } from './lineLabel';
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
const LABEL_HEIGHT = 15;
const VALUE_OFFSET = 23;
const MONTH_OFFSET = 18;
/** The target's name may grow with the student's text size up to this, so it still fits between the values. */
const TARGET_TEXT_LIMIT = 1.3;
/** Enough for the target's name, with a little room before the dashes start again. */
const LETTER_WIDTH = 7.4;
const TARGET_PADDING = 10;

/** One straight-line series with direct labels. Straight, because curves suggest values between points. */
export function TrendChart({ points, min, max, target, format, summary, height = 170 }: TrendChartProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const plotWidth = Math.max(0, width - PAD_SIDE * 2);
  const x = (index: number) => PAD_SIDE + (points.length === 1 ? plotWidth / 2 : (plotWidth * index) / (points.length - 1));
  const y = (value: number) => PAD_TOP + (1 - (Math.max(min, Math.min(max, value)) - min) / (max - min)) * (height - PAD_TOP - PAD_BOTTOM);
  const labelEvery = Math.max(1, Math.ceil((points.length * LABEL_WIDTH) / Math.max(plotWidth, 1)));
  const last = points.length - 1;
  const hasValue = (index: number) => index === last || index === 0 || points.length <= 6;

  const placeTarget = ({ value, label }: { value: number; label: string }) => {
    const scale = Math.min(Math.max(fontScale, 1), TARGET_TEXT_LIMIT);
    const size = { width: Math.ceil((label.length * LETTER_WIDTH + TARGET_PADDING) * scale), height: Math.ceil(LABEL_HEIGHT * scale) };
    const valueHeight = LABEL_HEIGHT * Math.max(fontScale, 1);
    const values = points.flatMap((point, i): Box[] => (hasValue(i) ? [{ left: x(i) - LABEL_WIDTH / 2, top: y(point.value) - VALUE_OFFSET, width: LABEL_WIDTH, height: valueHeight }] : []));
    const area = { left: 0, top: 0, width, height: height - MONTH_OFFSET };
    const place = placeLineLabel({ lineY: y(value), size, area, graph: points.map((point, i) => ({ x: x(i), y: y(point.value) })), taken: values });
    return { left: place.left, top: place.top, width: size.width, backgroundColor: place.isOnLine ? colors.surface : undefined };
  };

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
            <Text variant="caption" tone="secondary" align="center" numberOfLines={1} maxFontSizeMultiplier={TARGET_TEXT_LIMIT} style={[styles.target, placeTarget(target)]}>
              {target.label}
            </Text>
          ) : null}
          {points.map((point, i) => {
            const showLabel = i === last || (i % labelEvery === 0 && last - i >= labelEvery);
            return (
              <React.Fragment key={`${point.label}-${i}`}>
                {hasValue(i) ? (
                  <Text variant="caption" tabular align="center" style={[styles.label, { left: x(i) - LABEL_WIDTH / 2, top: y(point.value) - VALUE_OFFSET }]}>
                    {format(point.value)}
                  </Text>
                ) : null}
                {showLabel ? (
                  <Text variant="caption" tone="secondary" align="center" numberOfLines={1} style={[styles.label, { left: x(i) - LABEL_WIDTH / 2, top: height - MONTH_OFFSET }]}>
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
  target: { position: 'absolute' },
});
