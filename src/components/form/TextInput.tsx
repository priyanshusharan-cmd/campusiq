import React, { useState } from 'react';
import { StyleSheet, TextInput as NativeTextInput, View, type StyleProp, type TextInputProps as NativeTextInputProps, type ViewStyle } from 'react-native';
import { IconButton } from '@/components/ui/IconButton';
import type { IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { maxFontScale, textStyles, useTheme } from '@/theme';
import { FieldFrame, fieldStyles } from './FieldFrame';

export interface TextInputProps extends NativeTextInputProps {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  /** Unit after the value, such as "marks" or "%". */
  suffix?: string;
  iconRight?: IconName;
  /** What pressing the right icon does. Needed whenever `iconRight` is set. */
  iconRightLabel?: string;
  onIconRightPress?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
  ref?: React.Ref<NativeTextInput>;
}

export function TextInput({ label, required, hint, error, suffix, iconRight, iconRightLabel, onIconRightPress, containerStyle, style, multiline, onFocus, onBlur, ref, ...rest }: TextInputProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.primary : colors.border;

  return (
    <FieldFrame label={label} required={required} hint={hint} error={error} style={containerStyle}>
      <View style={[fieldStyles.box, multiline ? styles.multilineBox : null, { backgroundColor: colors.surface, borderColor }]}>
        <NativeTextInput
          ref={ref}
          accessibilityLabel={required ? `${label}, required` : label}
          aria-invalid={error ? true : undefined}
          maxFontSizeMultiplier={maxFontScale}
          placeholderTextColor={colors.textTertiary}
          multiline={multiline}
          style={[styles.input, { color: colors.textPrimary }, multiline ? styles.multilineInput : null, style]}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...rest}
        />
        {suffix ? <Text tone="secondary">{suffix}</Text> : null}
        {iconRight && onIconRightPress ? <IconButton icon={iconRight} label={iconRightLabel ?? label} onPress={onIconRightPress} style={styles.icon} /> : null}
      </View>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  input: { ...textStyles.body, lineHeight: undefined, flex: 1, minWidth: 0, minHeight: 46, paddingVertical: 0 },
  multilineBox: { alignItems: 'flex-start' },
  multilineInput: { minHeight: 104, paddingVertical: 12, textAlignVertical: 'top' },
  icon: { marginRight: -12 },
});
