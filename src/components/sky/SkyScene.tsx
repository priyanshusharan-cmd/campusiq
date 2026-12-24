import React, { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useCurrentMinute } from '@/stores/useCurrentMinute';
import { clockHandsPath } from './clockHands';
import { dim, dimPalette, skyPalettes, type SkyMode, type SkyPalette } from './skyPalette';

interface SkySceneProps {
  mode: SkyMode;
  width: number;
  height: number;
  /** Where the sun is along the college day, 0 to 1. Leave out to hide the sun's path. */
  sun?: number;
  /** Where each class starts along the college day, 0 to 1. */
  stops?: readonly number[];
  /** Dims the scene so it does not glare in dark mode. */
  dimmed?: boolean;
}

/** On wide displays the scene moves right, leaving the left half for the headline. */
const WIDE = 700;

/** Heavy clouds behind the name of a subject below its target, soft enough to read over. */
const RAIN_CLOUDS: readonly string[] = ['#566C86', '#5F7690'];

interface Arc {
  left: number;
  right: number;
  base: number;
  peak: number;
}

function pointOnArc({ left, right, base, peak }: Arc, t: number): [x: number, y: number] {
  const controlY = peak * 2 - base;
  return [left + (right - left) * t, (1 - t) ** 2 * base + 2 * t * (1 - t) * controlY + t * t * base];
}

function arcPath(arc: Arc, until = 1): string {
  const controlX = arc.left + ((arc.right - arc.left) / 2) * until;
  const controlY = arc.base + (arc.peak * 2 - arc.base * 2) * until;
  const [x, y] = pointOnArc(arc, until);
  return `M${arc.left} ${arc.base}Q${controlX} ${controlY} ${x} ${y}`;
}

const Cloud = ({ x, y, scale, fill, opacity }: { x: number; y: number; scale: number; fill: string; opacity: number }) => (
  <G transform={`translate(${x} ${y}) scale(${scale})`} fill={fill} opacity={opacity}>
    <Circle cx={22} cy={26} r={16} />
    <Circle cx={44} cy={18} r={20} />
    <Circle cx={68} cy={26} r={15} />
    <Rect x={8} y={24} width={74} height={18} rx={9} />
  </G>
);

const domePath = (cx: number, y: number, r: number) =>
  `M${cx - r} ${y}c0 ${-r * 0.95} ${r * 0.55} ${-r * 1.25} ${r} ${-r * 1.65}c${r * 0.45} ${r * 0.4} ${r} ${r * 0.7} ${r} ${r * 1.65}z`;

const Dome = ({ cx, y, r, palette }: { cx: number; y: number; r: number; palette: SkyPalette }) => (
  <>
    <Path d={domePath(cx, y, r)} fill={palette.dome} />
    <Rect x={cx - r - 2} y={y - 1} width={r * 2 + 4} height={4} rx={1} fill={palette.trim} />
    <Path d={`M${cx} ${y - r * 1.6}v${-r * 0.55}`} stroke={palette.trim} strokeWidth={1.8} strokeLinecap="round" />
  </>
);

/** The tower clock at the device's local time. On its own, so a new minute redraws only the clock and not the whole scene. */
const TowerClock = ({ palette }: { palette: SkyPalette }) => (
  <>
    <Circle cx={95} cy={11} r={5.5} fill={palette.dome} />
    <Path d={clockHandsPath(useCurrentMinute(), 95, 11, 2.4, 3.8)} stroke={palette.trim} strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </>
);

const Campus = ({ x, y, scale, palette }: { x: number; y: number; scale: number; palette: SkyPalette }) => {
  const arches = [4, 17, 30, 43, 56, 121, 134, 147, 160, 173];
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Rect y={26} width={190} height={46} fill={palette.wall} />
      <Rect y={23} width={190} height={5} fill={palette.trim} />
      {arches.map((left) => (
        <Path key={left} d={`M${left + 2.5} 68V48.400a4 4 0 0 1 8 0V68z`} fill={palette.opening} />
      ))}
      <Rect x={68} y={2} width={54} height={70} fill={palette.tower} />
      <Rect x={65} y={-1} width={60} height={5} fill={palette.trim} />
      <Path d="M81 72V32a14 14 0 0 1 28 0v40z" fill={palette.opening} />
      <TowerClock palette={palette} />
      <Dome cx={95} y={-1} r={21} palette={palette} />
      {[8, 182].map((cx) => (
        <G key={cx}>
          <Rect x={cx - 7} y={12} width={14} height={13} fill={palette.tower} />
          <Rect x={cx - 3} y={15} width={6} height={10} rx={3} fill={palette.opening} />
          <Dome cx={cx} y={12} r={8} palette={palette} />
        </G>
      ))}
    </G>
  );
};

const Tree = ({ x, y, scale, tones, trunk }: { x: number; y: number; scale: number; tones: readonly [string, string]; trunk: string }) => (
  <G transform={`translate(${x} ${y}) scale(${scale})`}>
    <Path d="M20 58V34M20 44l9-8" stroke={trunk} strokeWidth={3.5} strokeLinecap="round" fill="none" />
    <Circle cx={20} cy={20} r={17} fill={tones[0]} />
    <Circle cx={8} cy={28} r={10} fill={tones[0]} />
    <Circle cx={33} cy={27} r={11} fill={tones[0]} />
    <Circle cx={15} cy={14} r={7} fill={tones[1]} />
    <Circle cx={28} cy={23} r={5} fill={tones[1]} />
  </G>
);

/** Fractions of the golden ratio spread points evenly without visible rows or columns. */
const spread = (index: number, step: number) => (index * step) % 1;

const Stars = ({ width, height }: { width: number; height: number }) => (
  <>
    {Array.from({ length: Math.round(width / 9) }, (_, i) => (
      <Circle key={i} cx={spread(i + 1, 0.754877666) * width} cy={spread(i + 1, 0.569840291) * height * 0.62} r={i % 6 ? 0.8 : 1.5} fill="#fff" opacity={0.3 + (i % 4) * 0.13} />
    ))}
  </>
);

const Rainfall = ({ width, height }: { width: number; height: number }) => (
  <>
    {Array.from({ length: Math.round(width / 11) }, (_, i) => (
      <Path key={i} d={`M${spread(i + 1, 0.754877666) * width} ${height * (0.52 + spread(i + 1, 0.569840291) * 0.32)}l-5 15`} stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.5} />
    ))}
  </>
);

/**
 * The college day as a landscape: the campus under a sky that follows the time of day,
 * or the attendance outlook of one subject. Decorative; every fact it shows is also text.
 */
export const SkyScene = React.memo(function SkyScene({ mode, width, height, sun, stops = [], dimmed = false }: SkySceneProps) {
  const id = useId();
  const palette = dimmed ? dimPalette(skyPalettes[mode]) : skyPalettes[mode];
  const white = dimmed ? dim('#FFFFFF') : '#FFFFFF';
  const [darkCloud, middleCloud] = mode === 'rain' ? (dimmed ? RAIN_CLOUDS.map(dim) : RAIN_CLOUDS) : [palette.sky[0], palette.sky[0]];
  const isWide = width >= WIDE;
  const ground = height - 40;
  const centre = isWide ? width * 0.72 : width / 2;
  const arc: Arc = { left: isWide ? width * 0.47 : 24, right: width - 24, base: ground - 82, peak: ground - (isWide ? 178 : 164) };
  const showSunPath = sun !== undefined && (mode === 'day' || mode === 'evening');
  const [sunX, sunY] = pointOnArc(arc, sun ?? 0);
  const overcast = mode === 'rain' || mode === 'cloudy';

  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={StyleSheet.absoluteFill} aria-hidden>
      <Defs>
        <LinearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={palette.sky[0]} />
          <Stop offset="0.55" stopColor={palette.sky[1]} />
          <Stop offset="0.92" stopColor={palette.sky[2]} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill={`url(#${id}-sky)`} />

      {mode === 'night' ? (
        <>
          <Stars width={width} height={height} />
          <Circle cx={width - 84} cy={ground - 170} r={46} fill="#F4EFD6" opacity={0.12} />
          <Circle cx={width - 84} cy={ground - 170} r={30} fill="#F7F1D5" />
          <Circle cx={width - 93} cy={ground - 177} r={5} fill="#E4DCB8" />
          <Circle cx={width - 77} cy={ground - 161} r={6} fill="#E4DCB8" />
        </>
      ) : null}

      {overcast ? (
        <>
          <Cloud x={centre - 170} y={height * 0.06} scale={2} fill={darkCloud} opacity={mode === 'rain' ? 0.7 : 0.45} />
          <Cloud x={centre + 40} y={height * 0.2} scale={1.7} fill={middleCloud} opacity={mode === 'rain' ? 0.75 : 0.4} />
          <Cloud x={centre - 190} y={ground - 116} scale={mode === 'rain' ? 1.5 : 1.3} fill={white} opacity={mode === 'rain' ? 0.55 : 0.85} />
          {mode === 'rain' ? <Rainfall width={width} height={height} /> : <Cloud x={width - 120} y={ground - 112} scale={1.1} fill={white} opacity={0.85} />}
        </>
      ) : null}

      {showSunPath ? (
        <>
          <Path d={arcPath(arc)} fill="none" stroke="#fff" strokeWidth={2.5} strokeDasharray="1 8" strokeLinecap="round" opacity={0.85} />
          <Path d={arcPath(arc, sun)} fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" />
          {stops.map((stop) => {
            const [x, y] = pointOnArc(arc, stop);
            return <Circle key={stop} cx={x} cy={y} r={7} fill={stop <= sun ? '#fff' : palette.sky[0]} stroke="#fff" strokeWidth={3} />;
          })}
          <Circle cx={sunX} cy={sunY} r={28} fill="#FFE27A" opacity={0.3} />
          <Circle cx={sunX} cy={sunY} r={21} fill="#FFE27A" opacity={0.5} />
          <Circle cx={sunX} cy={sunY} r={14.5} fill="#FFD23F" />
        </>
      ) : null}
      {mode === 'day' ? (
        <>
          <Cloud x={width - 128} y={arc.base - 34} scale={1} fill={white} opacity={0.95} />
          <Cloud x={isWide ? width * 0.42 : -18} y={isWide ? 40 : arc.base - 6} scale={0.8} fill={white} opacity={0.9} />
        </>
      ) : null}

      <Path d={`M0 ${ground - 44}C${width * 0.18} ${ground - 84} ${width * 0.34} ${ground - 60} ${width * 0.5} ${ground - 52}S${width * 0.84} ${ground - 92} ${width} ${ground - 56}V${height}H0z`} fill={palette.hills[0]} />
      <Campus x={centre - 114} y={ground - 74} scale={1.2} palette={palette} />
      <Tree x={centre - 176} y={ground - 58} scale={1.15} tones={palette.treeLeft} trunk={palette.trunk} />
      <Tree x={centre + 122} y={ground - 66} scale={1.3} tones={palette.treeRight} trunk={palette.trunk} />
      <Path d={`M0 ${ground - 2}C${width * 0.22} ${ground - 22} ${width * 0.4} ${ground + 2} ${width * 0.58} ${ground - 8}S${width * 0.88} ${ground - 24} ${width} ${ground - 6}V${height}H0z`} fill={palette.hills[1]} />
      <Path d={`M0 ${ground + 20}C${width * 0.3} ${ground + 2} ${width * 0.6} ${ground + 26} ${width} ${ground + 8}V${height}H0z`} fill={palette.hills[2]} />
    </Svg>
  );
});
