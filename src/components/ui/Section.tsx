import React from 'react';
import { StyleSheet, View } from 'react-native';
import { layout, spacing } from '@/theme';
import { Button } from './Button';
import { Text } from './Text';

interface SectionProps {
  title?: string;
  /** Short note under the content, for legends and explanations. */
  footnote?: string;
  action?: { label: string; onPress: () => void };
  /** Lines the title up with content that has no card around it. */
  flush?: boolean;
  children: React.ReactNode;
}

/** A titled block on a screen. The title sits close to its content and far from the block above. */
export function Section({ title, footnote, action, flush = false, children }: SectionProps) {
  return (
    <View style={styles.section}>
      {title ? (
        <View style={[styles.header, flush ? null : styles.inset]}>
          <Text variant="h3" heading style={styles.title}>
            {title}
          </Text>
          {action ? <Button label={action.label} onPress={action.onPress} variant="quiet" size="sm" style={styles.action} /> : null}
        </View>
      ) : null}
      {children}
      {footnote ? (
        <Text variant="small" tone="secondary" style={flush ? null : styles.inset}>
          {footnote}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 },
  title: { flex: 1 },
  action: { marginRight: -14 },
  /** Matches the screen gutter when the content is a card. */
  inset: { paddingHorizontal: layout.gutter - layout.cardGutter },
});
