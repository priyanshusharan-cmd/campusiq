import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Card } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { spacing } from '@/theme';

interface PanelProps {
  /** Applies on phones, where the content sits directly on the page. */
  phoneStyle?: StyleProp<ViewStyle>;
  /** Applies to the card on laptops. */
  wideStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** A card on laptops and the bare page on phones. */
export function Panel({ phoneStyle, wideStyle, children }: PanelProps) {
  const { isWide } = useLayout();
  if (!isWide) return <View style={phoneStyle}>{children}</View>;
  return (
    <Card padding={0} style={wideStyle}>
      <View style={styles.content}>{children}</View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg },
});
