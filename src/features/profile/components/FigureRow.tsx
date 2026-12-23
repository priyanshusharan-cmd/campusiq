import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { spacing, useTheme } from '@/theme';

interface FigureRowProps {
  title: string;
  /** What the number assumes or means, in one line. */
  note?: string;
  /** Pass "–" when there is no number yet. */
  figure: string;
  onPress?: () => void;
}

/** A name with its number on the right, like the subjects in Attendance and Grades. */
export function FigureRow({ title, note, figure, onPress }: FigureRowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={[title, figure === '–' ? 'no number yet' : figure, note].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? { backgroundColor: colors.surfacePressed } : null]}
    >
      <View style={styles.text}>
        <Text variant="bodySemiBold">{title}</Text>
        {note ? (
          <Text variant="small" tone="secondary">
            {note}
          </Text>
        ) : null}
      </View>
      <Text variant="stat" tabular>
        {figure}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 58, paddingVertical: 10, paddingHorizontal: spacing.lg },
  text: { flex: 1, minWidth: 0 },
});
