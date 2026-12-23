import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useLayout } from '@/hooks/useLayout';
import { spacing } from '@/theme';

/** One column on phones, two on wide screens. Fills the columns one by one, so blocks of any height fit. */
export function CardGrid({ children }: { children: React.ReactNode }) {
  const { isWide } = useLayout();
  const items = React.Children.toArray(children);
  if (!isWide) return <>{items}</>;
  return (
    <View style={styles.columns}>
      {[0, 1].map((column) => (
        <View key={column} style={styles.column}>
          {items.filter((_, index) => index % 2 === column)}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl },
  column: { flex: 1, minWidth: 0, gap: spacing['2xl'] },
});
