import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '@/components/ui/Text';
import { radius, spacing } from '@/theme';
import { useRevealedError } from './revealError';

export interface FieldFrameProps {
  label: string;
  /** Shows a red asterisk. For fields that can't be left empty. */
  required?: boolean;
  /** Help shown under the field until there is an error. */
  hint?: string;
  /** Says what is wrong and how to fix it. */
  error?: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Label above, control, then hint or error below. Shared by every form control. */
export function FieldFrame({ label, required, hint, error, style, children }: FieldFrameProps) {
  const note = error ?? hint;
  const view = useRevealedError(error);
  return (
    <View ref={view} collapsable={false} style={[styles.frame, style]}>
      <Text variant="smallSemiBold">
        {label}
        {required ? <Text variant="smallSemiBold" tone="danger" accessibilityLabel="required">{' *'}</Text> : null}
      </Text>
      {children}
      {note ? (
        <Text variant="small" tone={error ? 'danger' : 'secondary'} accessibilityLiveRegion={error ? 'polite' : 'none'}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

/** Box shared by text fields, selects and date fields so they line up in a form. */
export const fieldStyles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', minHeight: 50, borderWidth: 1.5, borderRadius: radius.lg, borderCurve: 'continuous', paddingHorizontal: spacing.lg, gap: spacing.sm },
});

const styles = StyleSheet.create({
  frame: { gap: 6 },
});
