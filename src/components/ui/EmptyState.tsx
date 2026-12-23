import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing, useTheme } from '@/theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

interface EmptyStateAction {
  label: string;
  onPress: () => void;
}

interface EmptyStateProps {
  icon: IconName;
  title: string;
  /** What to do next, in one sentence. */
  message?: string;
  action?: EmptyStateAction;
  /** Other ways to get there, below the main one. */
  others?: readonly EmptyStateAction[];
}

export function EmptyState({ icon, title, message, action, others = [] }: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.box}>
      <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
        <Icon name={icon} size={30} color={colors.onPrimarySoft} />
      </View>
      <Text variant="h3" align="center" heading>
        {title}
      </Text>
      {message ? (
        <Text tone="secondary" align="center" style={styles.message}>
          {message}
        </Text>
      ) : null}
      {action ? <Button label={action.label} onPress={action.onPress} style={styles.action} /> : null}
      {others.map(({ label, onPress }) => (
        <Button key={label} label={label} variant="secondary" onPress={onPress} style={styles.other} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', paddingVertical: spacing['3xl'], paddingHorizontal: spacing['2xl'], gap: spacing.xs },
  icon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  message: { maxWidth: 320 },
  action: { alignSelf: 'center', marginTop: spacing.md },
  other: { alignSelf: 'center', marginTop: spacing.sm },
});
