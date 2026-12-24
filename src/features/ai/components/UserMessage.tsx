import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { radius, spacing, useTheme } from '@/theme';
import type { ChatMessage } from '../messages';

export function UserMessage({ message }: { message: ChatMessage }) {
  const { colors } = useTheme();
  return (
    <View style={styles.message}>
      {message.image ? <Image source={{ uri: message.image.uri }} accessibilityLabel="The photo you sent" style={styles.photo} contentFit="cover" /> : null}
      {!message.image && message.hadPhoto ? (
        <Text variant="small" tone="secondary">
          You Sent a Photo
        </Text>
      ) : null}
      {message.content ? (
        <View style={[styles.bubble, { backgroundColor: colors.primarySoft }]}>
          <Text color={colors.onPrimarySoft} selectable>
            {message.content}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  message: { alignItems: 'flex-end', gap: spacing.sm },
  bubble: { maxWidth: '86%', borderRadius: radius.card, borderCurve: 'continuous', paddingHorizontal: spacing.lg, paddingVertical: 10 },
  photo: { width: 200, height: 150, borderRadius: radius.card },
});
