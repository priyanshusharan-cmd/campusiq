import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { setSystemTheme } from '@/platform/systemTheme';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { ensureReadable, mix, readableOn } from './colorMath';
import { darkColors, DEFAULT_ACCENT, lightColors, type ThemeColors, type ThemeMode } from './colors';
import { shadows } from './shadows';
import { iconSize, layout, radius, spacing } from './spacing';
import { fontFamily, textStyles } from './typography';

export interface Theme {
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  iconSize: typeof iconSize;
  layout: typeof layout;
  textStyles: typeof textStyles;
  fontFamily: typeof fontFamily;
  shadows: typeof shadows;
  isDark: boolean;
  toggleTheme: () => void;
}

interface ThemeContextValue {
  theme: Theme;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

/** Applies the student's accent while keeping text on it, and in it, readable. */
function withAccent(base: ThemeColors, accent: string, isDark: boolean): ThemeColors {
  if (!accent || accent === DEFAULT_ACCENT) return base;
  const primary = ensureReadable(accent, base.surface, base.textPrimary);
  const primarySoft = mix(base.surface, accent, isDark ? 0.24 : 0.13);
  return {
    ...base,
    primary,
    onPrimary: readableOn(primary),
    primarySoft,
    onPrimarySoft: ensureReadable(accent, primarySoft, base.textPrimary),
  };
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const mode = useSettingsStore((s) => s.theme);
  const accentColor = useSettingsStore((s) => s.accentColor);
  const setMode = useSettingsStore((s) => s.setTheme);
  const isDark = mode === 'system' ? systemScheme === 'dark' : mode === 'dark';

  useEffect(() => setSystemTheme(mode), [mode]);

  const toggleTheme = useCallback(() => setMode(isDark ? 'light' : 'dark'), [isDark, setMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      setMode,
      theme: {
        colors: withAccent(isDark ? darkColors : lightColors, accentColor, isDark),
        spacing,
        radius,
        iconSize,
        layout,
        textStyles,
        fontFamily,
        shadows,
        isDark,
        toggleTheme,
      },
    }),
    [accentColor, isDark, mode, setMode, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeContext(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useThemeContext must be used inside ThemeProvider');
  return context;
}

export function useTheme(): Theme {
  return useThemeContext().theme;
}
