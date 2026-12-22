import React, { useState } from 'react';
import { TextInput, type TextInputProps } from './TextInput';

interface NumberFieldProps extends Omit<TextInputProps, 'value' | 'onChangeText' | 'keyboardType' | 'inputMode' | 'onChange'> {
  /** Undefined when the field is empty. */
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  min?: number;
  max?: number;
  /** Digits allowed after the decimal point. */
  decimals?: number;
}

const toText = (value: number | undefined) => (value === undefined ? '' : String(value));

/** Accepts only numbers, and says so when one is out of range. */
export function NumberField({ value, onChange, min = 0, max, decimals = 0, error, onBlur, ...rest }: NumberFieldProps) {
  // Keeps partial input such as "8." while it is being typed.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? toText(value);
  const outOfRange = value !== undefined && (value < min || (max !== undefined && value > max));
  const rangeError = max === undefined ? `Enter ${min} or more.` : `Enter a number from ${min} to ${max}.`;
  const pattern = decimals > 0 ? new RegExp(`^\\d*(\\.\\d{0,${decimals}})?$`) : /^\d*$/;

  return (
    <TextInput
      {...rest}
      inputMode={decimals > 0 ? 'decimal' : 'numeric'}
      value={text}
      error={error ?? (outOfRange ? rangeError : undefined)}
      onChangeText={(next) => {
        const normalised = next.replace(',', '.');
        if (!pattern.test(normalised)) return;
        setDraft(normalised);
        onChange(normalised === '' || normalised === '.' ? undefined : Number(normalised));
      }}
      onBlur={(event) => {
        setDraft(null);
        onBlur?.(event);
      }}
    />
  );
}
