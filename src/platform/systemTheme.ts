import { Appearance } from 'react-native';

/** Gives the keyboard, alerts and pickers of the phone the same look as the app. */
export function setSystemTheme(mode: 'system' | 'light' | 'dark'): void {
  Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
}
