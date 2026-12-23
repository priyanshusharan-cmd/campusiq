import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text } from '@/components/ui';
import { MIN_TOUCH, spacing, useTheme } from '@/theme';

/** What is happening while an answer is being written. Pressing it explains the wait. */
export function AssistantActivity({ status }: { status: string }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityLabel={status} aria-expanded={open} aria-busy onPress={() => setOpen(!open)} style={styles.row}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text variant="smallMedium" tone="secondary" accessibilityLiveRegion="polite">
          {status}
        </Text>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} />
      </Pressable>
      {open ? (
        <Text variant="small" tone="secondary">
          Reading a photo can take a minute or two. Changes to your data are checked first and shown to you. Nothing is saved until you confirm.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: MIN_TOUCH },
});
