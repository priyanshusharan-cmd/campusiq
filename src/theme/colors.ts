export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeColors {
  /** Screen ground, behind cards. */
  bg: string;
  /** Cards, sheets, tab bar. */
  surface: string;
  /** The selected part of a control, lighter than its track in both themes. */
  raised: string;
  /** Fields, steppers and quiet buttons on a surface. */
  surfaceMuted: string;
  /** Pressed state of a row. */
  surfacePressed: string;

  border: string;
  divider: string;
  /** Unfilled part of a meter. */
  track: string;

  textPrimary: string;
  textSecondary: string;
  /** Placeholders and axis labels. Still readable, never for meaning alone. */
  textTertiary: string;

  /** Anything that can be pressed or is selected. */
  primary: string;
  onPrimary: string;
  primarySoft: string;
  onPrimarySoft: string;

  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  onDanger: string;

  /** Forecast palette: sun means fine, rain means below target. */
  sun: string;
  rain: string;
  rainDrop: string;
  cloud: string;

  scrim: string;
  white: string;
}

export const lightColors: ThemeColors = {
  bg: '#F1F5FA',
  surface: '#FFFFFF',
  raised: '#FFFFFF',
  surfaceMuted: '#EDF2F8',
  surfacePressed: '#F1F5FA',

  border: '#D8E1EC',
  divider: '#E4EAF2',
  track: '#E3EAF3',

  textPrimary: '#10192B',
  textSecondary: '#526075',
  textTertiary: '#667389',

  primary: '#1C66CC',
  onPrimary: '#FFFFFF',
  primarySoft: '#E3EEFC',
  onPrimarySoft: '#174F9E',

  success: '#1A7548',
  successSoft: '#E1F4E9',
  warning: '#855600',
  warningSoft: '#FFF1CC',
  danger: '#B3322A',
  dangerSoft: '#FBE8E6',
  onDanger: '#FFFFFF',

  sun: '#FFC72E',
  rain: '#6F86A6',
  rainDrop: '#2F7DE1',
  cloud: '#9DB4CF',

  scrim: 'rgba(11, 24, 54, 0.5)',
  white: '#FFFFFF',
};

export const darkColors: ThemeColors = {
  bg: '#0C1124',
  surface: '#161C36',
  raised: '#414C7E',
  surfaceMuted: '#222A4C',
  surfacePressed: '#1D2443',

  border: '#323C64',
  divider: '#262E50',
  track: '#2B345A',

  textPrimary: '#F3F6FF',
  textSecondary: '#AAB4D2',
  textTertiary: '#8F9BBE',

  primary: '#8DB8FF',
  onPrimary: '#0C1124',
  primarySoft: '#22305C',
  onPrimarySoft: '#C2D9FF',

  success: '#6FD6A0',
  successSoft: '#143829',
  warning: '#FFD06B',
  warningSoft: '#3B2F10',
  danger: '#FF9C92',
  dangerSoft: '#43201F',
  onDanger: '#2B0906',

  sun: '#FFC72E',
  rain: '#8CA1C2',
  rainDrop: '#6BA8FF',
  cloud: '#A9BCD6',

  scrim: 'rgba(3, 6, 18, 0.66)',
  white: '#FFFFFF',
};

/** Stored as "no custom accent chosen". Kept from earlier versions so saved settings still work. */
export const DEFAULT_ACCENT = '#7C5CFC';

/** Offered for new subjects. Saturated enough to carry white or ink text. */
export const subjectColors = [
  '#2050E0',
  '#D8401F',
  '#0A7A5E',
  '#B52A78',
  '#FFBE1A',
  '#0B7C93',
  '#6A3FC4',
  '#A8480B',
  '#3F7D20',
  '#C22B45',
  '#3A5A8C',
  '#8A5A00',
] as const;

/** Picks a stable colour for a subject from its name. */
export function colorFromString(text: string): string {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return subjectColors[Math.abs(hash) % subjectColors.length];
}
