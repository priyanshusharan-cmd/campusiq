import React, { useState } from 'react';
import { View } from 'react-native';
import { fontFamily, useTheme } from '@/theme';
import type { DateTimeFieldProps } from './dateTimeValue';
import { FieldFrame, fieldStyles } from './FieldFrame';

/** The browser's own date or time input, which already handles typing and keyboards. */
export function DateTimeField({ mode, label, value, onChange, min, max, required, hint, error }: DateTimeFieldProps) {
  const { colors, isDark } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.primary : colors.border;

  return (
    <FieldFrame label={label} required={required} hint={hint} error={error}>
      <View style={[fieldStyles.box, { backgroundColor: colors.surface, borderColor }]}>
        <input
          type={mode}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          value={value}
          min={mode === 'date' ? min : undefined}
          max={mode === 'date' ? max : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(event) => onChange(event.currentTarget.value)}
          style={{ flex: 1, minWidth: 0, minHeight: 46, border: 0, background: 'transparent', color: colors.textPrimary, fontFamily: fontFamily.regular, fontSize: 16, colorScheme: isDark ? 'dark' : 'light' }}
        />
      </View>
    </FieldFrame>
  );
}
