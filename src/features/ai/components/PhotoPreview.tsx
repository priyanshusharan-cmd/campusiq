import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton, Text } from '@/components/ui';
import { radius, spacing } from '@/theme';
import type { ChatPhoto } from '../photos/chatPhoto';

/** The photo that goes with the next message. */
export function PhotoPreview({ photo, onRemove }: { photo: ChatPhoto; onRemove: () => void }) {
  return (
    <View style={styles.row}>
      <Image source={{ uri: photo.uri }} accessibilityLabel="Photo to send" style={styles.photo} contentFit="cover" />
      <Text variant="small" tone="secondary" style={styles.text}>
        Photo Added
      </Text>
      <IconButton icon="close" label="Remove Photo" onPress={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  photo: { width: 56, height: 56, borderRadius: radius.md },
  text: { flex: 1 },
});
