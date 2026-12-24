import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSettingsStore } from '@/stores';
import { darkColors, DEFAULT_ACCENT, ensureReadable, lightColors, useTheme } from '@/theme';
import { getAccentColors } from '../accentColors';
import { ChoiceRow } from './ChoiceRow';

export function AccentRow() {
  const { colors, isDark } = useTheme();
  const accent = useSettingsStore((s) => s.accentColor);
  const setAccentColor = useSettingsStore((s) => s.setAccentColor);
  // Shows each colour as buttons will really look, after it is adjusted to stay readable.
  const getApplied = (value: string) => (value === DEFAULT_ACCENT ? (isDark ? darkColors : lightColors).primary : ensureReadable(value, colors.surface, colors.textPrimary));

  return (
    <ChoiceRow
      title="Accent Colour"
      icon="color-palette-outline"
      value={accent}
      onChange={setAccentColor}
      options={getAccentColors(accent).map(({ value, name }) => ({
        value,
        label: name,
        leading: <View style={[styles.swatch, { backgroundColor: getApplied(value) }]} />,
      }))}
    />
  );
}

const styles = StyleSheet.create({
  swatch: { width: 26, height: 26, borderRadius: 13 },
});
