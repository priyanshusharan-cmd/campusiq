import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { spacing, useTheme } from '@/theme';
import { Card } from './Card';
import { Text } from './Text';

export interface Stat {
  label: string;
  /** Pass "–" when there is no number yet. */
  value: string;
  onPress?: () => void;
}

/** Two to four numbers side by side in one card. */
export function StatRow({ stats }: { stats: readonly Stat[] }) {
  const { colors } = useTheme();
  return (
    <Card padding={0} style={styles.card}>
      {stats.map((stat) => (
        <Pressable
          key={stat.label}
          disabled={!stat.onPress}
          accessibilityRole={stat.onPress ? 'button' : 'text'}
          accessibilityLabel={`${stat.label}, ${stat.value === '–' ? 'no data yet' : stat.value}`}
          onPress={stat.onPress}
          style={({ pressed }) => [styles.stat, pressed ? { backgroundColor: colors.surfacePressed } : null]}
        >
          <Text variant="stat" tabular numberOfLines={1}>
            {stat.value}
          </Text>
          <Text variant="small" tone="secondary">
            {stat.label}
          </Text>
        </Pressable>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', paddingHorizontal: spacing.xs },
  stat: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', gap: 1, paddingHorizontal: spacing.md, paddingVertical: 14 },
});
