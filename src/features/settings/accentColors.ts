import { DEFAULT_ACCENT } from '@/theme';

interface AccentColor {
  value: string;
  name: string;
}

/** The first one is the app's own blue. It is saved under the value earlier versions used for "no choice made". */
const ACCENT_COLORS: readonly AccentColor[] = [
  { value: DEFAULT_ACCENT, name: 'Blue' },
  { value: '#7A4FD6', name: 'Violet' },
  { value: '#0EA5E9', name: 'Sky blue' },
  { value: '#10B981', name: 'Emerald' },
  { value: '#F43F5E', name: 'Rose' },
  { value: '#F59E0B', name: 'Amber' },
];

/** The assistant can set any colour, so one that is not in the list stays selectable. */
export function getAccentColors(current: string): readonly AccentColor[] {
  return ACCENT_COLORS.some(({ value }) => value === current) ? ACCENT_COLORS : [...ACCENT_COLORS, { value: current, name: 'Your own colour' }];
}
