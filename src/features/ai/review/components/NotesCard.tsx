import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Icon, Text } from '@/components/ui';
import { spacing, useTheme } from '@/theme';

/** What the student should know about a photo before saving. Nothing here has to be fixed. */
export function NotesCard({ notes }: { notes: readonly string[] }) {
  const { colors } = useTheme();
  return (
    <Card style={styles.card}>
      <Text variant="bodySemiBold">Good to Know</Text>
      {notes.map((note) => (
        <View key={note} style={styles.note}>
          <Icon name="information-circle-outline" size={18} color={colors.textSecondary} />
          <Text variant="small" tone="secondary" style={styles.text}>
            {note}
          </Text>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  note: { flexDirection: 'row', gap: spacing.sm },
  text: { flex: 1 },
});
