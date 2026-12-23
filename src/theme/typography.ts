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
  figure: style('extraBold', 58, 60, -2.3),
  /** Headline on the sky. */
  hero: style('extraBold', 33, 38, -0.66),
  /** Screen titles. */
  h1: style('extraBold', 30, 38, -0.6),
  /** The answer on a card, sheet titles. */
  h2: style('extraBold', 23, 29, -0.23),
  /** Section titles. */
  h3: style('bold', 18, 24, -0.1),
  /** Numbers inside rows and cards. */
  stat: style('extraBold', 21, 25),
  body: style('regular', 16, 23),
  bodyMedium: style('medium', 17, 22),
  /** Names in rows. */
  bodySemiBold: style('semiBold', 17, 22),
  button: style('bold', 17, 22),
  buttonSmall: style('bold', 16, 20),
  /** The line beside a big figure or a grade. */
  detail: style('regular', 15, 21),
  small: style('regular', 14, 19),
  smallMedium: style('medium', 14, 19),
  smallSemiBold: style('semiBold', 14, 19),
  /** Smallest size in the app: tab labels, calendar weekdays, axis labels. */
  caption: style('medium', 12, 15),
  captionBold: style('bold', 12, 15),
} as const;

export type TextVariant = keyof typeof textStyles;

/** Keeps digits the same width so columns and live numbers do not jump. */
export const tabularNumbers: TextStyle = { fontVariant: ['tabular-nums'] };

/** Large type settings are respected up to the point where fixed layouts would break. */
export const maxFontScale = 1.5;
