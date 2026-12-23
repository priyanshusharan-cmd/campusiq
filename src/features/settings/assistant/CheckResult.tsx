import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Icon, Text } from '@/components/ui';
import { spacing, useTheme } from '@/theme';
import type { ConnectionCheck } from './useConnectionCheck';

export function CheckResult({ check }: { check: ConnectionCheck }) {
  const { colors } = useTheme();
  if (check.status === 'idle') return null;
  if (check.status === 'checking') {
    return (
      <View accessibilityLiveRegion="polite" style={styles.row}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text variant="small" tone="secondary" style={styles.text}>
          Testing the connection…
        </Text>
      </View>
    );
  }
  const passed = check.status === 'passed';

  return (
    <View accessibilityLiveRegion="polite" style={styles.row}>
      <Icon name={passed ? 'checkmark-circle' : 'alert-circle'} size={20} color={passed ? colors.success : colors.danger} />
      <Text variant="small" tone={passed ? 'secondary' : 'danger'} style={styles.text}>
        {check.message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  text: { flex: 1 },
});
