import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { MIN_TOUCH } from '@/theme';
import { Text } from './Text';

/** The way back to today from another week or month. Plain text, because it only moves the view. */
export function TodayLink({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Today" accessibilityHint="Goes back to today" onPress={onPress} hitSlop={8} style={({ pressed }) => [styles.link, pressed ? styles.pressed : null]}>
      <Text variant="bodySemiBold" tone="accent">
        Today
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  pressed: { opacity: 0.6 },
});
