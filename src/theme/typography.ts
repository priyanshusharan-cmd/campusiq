import type { TextStyle } from 'react-native';

/**
 * Figtree everywhere. Each weight is its own font file, so styles set a family and
 * never `fontWeight`: combining the two makes platforms fake a bolder weight.
 */
export const fontFamily = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semiBold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  extraBold: 'Figtree_800ExtraBold',
} as const;

const style = (family: keyof typeof fontFamily, fontSize: number, lineHeight: number, letterSpacing = 0): TextStyle => ({
  fontFamily: fontFamily[family],
  fontSize,
  lineHeight,
  letterSpacing,
});

export const textStyles = {
  /** One headline number per screen, such as overall attendance. */
  figure: style('extraBold', 56, 60, -2),
  /** Headline on the sky. */
  hero: style('extraBold', 32, 38, -0.6),
  /** Screen titles. */
  h1: style('extraBold', 28, 34, -0.5),
  /** The answer on a card, sheet titles. */
  h2: style('extraBold', 22, 28, -0.3),
  /** Section titles. */
  h3: style('bold', 18, 24, -0.1),
  /** Numbers inside rows and cards. */
  stat: style('extraBold', 22, 27, -0.3),
  body: style('regular', 16, 23),
  bodyMedium: style('medium', 16, 22),
  bodySemiBold: style('semiBold', 16, 22),
  small: style('regular', 14, 19),
  smallMedium: style('medium', 14, 19),
  smallSemiBold: style('semiBold', 14, 19),
  /** Smallest size in the app: tab labels, calendar weekdays, axis labels. */
  caption: style('medium', 12, 16),
} as const;

export type TextVariant = keyof typeof textStyles;

/** Keeps digits the same width so columns and live numbers do not jump. */
export const tabularNumbers: TextStyle = { fontVariant: ['tabular-nums'] };

/** Large type settings are respected up to the point where fixed layouts would break. */
export const maxFontScale = 1.5;
