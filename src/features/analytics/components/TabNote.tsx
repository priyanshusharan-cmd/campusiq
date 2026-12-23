import React from 'react';
import { StyleSheet } from 'react-native';
import { Section, Text } from '@/components/ui';
import { layout } from '@/theme';

/** Says what is missing where a chart or list would be. */
export function TabNote({ title, text }: { title?: string; text: string }) {
  return (
    <Section title={title}>
      <Text tone="secondary" style={styles.text}>
        {text}
      </Text>
    </Section>
  );
}

const styles = StyleSheet.create({
  text: { paddingHorizontal: layout.gutter - layout.cardGutter },
});
