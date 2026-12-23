import React, { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { maxFontScale, MIN_TOUCH, radius, tabularNumbers, textStyles, useTheme } from '@/theme';

interface MarkInputProps {
  /** Says which mark this is. The row around it shows the name. */
  label: string;
  /** Undefined when the field is empty. */
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  placeholder: string;
  hasProblem: boolean;
  ref?: React.Ref<TextInput>;
}

const MARKS_PATTERN = /^\d{0,3}(\.\d{0,2})?$/;

/** A small number box for lists of marks, where a labelled field in every row would be too much. */
export function MarkInput({ label, value, onChange, placeholder, hasProblem, ref }: MarkInputProps) {
  const { colors } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  // Keeps partial input such as "8." while it is being typed.
  const [draft, setDraft] = useState<string | null>(null);
  const borderColor = hasProblem ? colors.danger : isFocused ? colors.primary : colors.border;

  const change = (text: string) => {
    const typed = text.replace(',', '.');
    if (!MARKS_PATTERN.test(typed)) return;
    setDraft(typed);
    onChange(typed === '' || typed === '.' ? undefined : Number(typed));
  };

  return (
    <TextInput
      ref={ref}
      accessibilityLabel={label}
      aria-invalid={hasProblem}
      inputMode="decimal"
      selectTextOnFocus
      maxFontSizeMultiplier={maxFontScale}
      placeholder={placeholder}
      placeholderTextColor={colors.textTertiary}
      value={draft ?? (value === undefined ? '' : String(value))}
      onChangeText={change}
      onFocus={() => setIsFocused(true)}
      onBlur={() => {
        setIsFocused(false);
        setDraft(null);
      }}
      style={[styles.input, { color: colors.textPrimary, borderColor }]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    ...textStyles.bodySemiBold,
    ...tabularNumbers,
    lineHeight: undefined,
    width: 66,
    minHeight: MIN_TOUCH,
    borderWidth: 1.5,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    paddingVertical: 0,
    paddingHorizontal: 6,
    textAlign: 'center',
  },
});
