import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';

interface TwoColumnsProps {
  /** The answer and its list. A little wider than the side. */
  main: React.ReactNode;
  side: React.ReactNode;
}

/** The desktop arrangement of the grade screens. */
export function TwoColumns({ main, side }: TwoColumnsProps) {
  return (
    <View style={styles.columns}>
      <View style={styles.main}>{main}</View>
      <View style={styles.side}>{side}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl },
  main: { flex: 4, minWidth: 0, gap: spacing['2xl'] },
  side: { flex: 3, minWidth: 0, gap: spacing['2xl'] },
});
