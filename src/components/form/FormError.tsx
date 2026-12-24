import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useRevealedError } from './revealError';

/** An error about several fields together, such as a class that overlaps another one. */
export function FormError({ message, style }: { message: string; style?: StyleProp<ViewStyle> }) {
  const view = useRevealedError(message);
  return (
    <View ref={view} collapsable={false} style={style}>
      <Text variant="small" tone="danger" accessibilityLiveRegion="polite">
        {message}
      </Text>
    </View>
  );
}
