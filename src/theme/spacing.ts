export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
  '6xl': 64,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  card: 22,
  pass: 28,
  sheet: 28,
  full: 9999,
} as const;

export const iconSize = { sm: 16, md: 20, lg: 24, xl: 28 } as const;

/** Smallest comfortable touch target, in points. */
export const MIN_TOUCH = 44;

export const layout = {
  /** Left and right edge of text on a screen. */
  gutter: 20,
  /** Left and right edge of cards on a screen. */
  cardGutter: 12,
  tabBarHeight: 62,
  sideNavWidth: 236,
  /** Reading width for single-column screens on large displays. */
  contentMaxWidth: 720,
  pageMaxWidth: 1120,
} as const;
