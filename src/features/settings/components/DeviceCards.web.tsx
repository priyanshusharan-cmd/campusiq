import React from 'react';
import { StyleSheet } from 'react-native';
import { Text } from '@/components/ui';
import { layout } from '@/theme';

/** Browsers can't do these, so there is nothing to switch on here. */
export function DeviceCards() {
  return (
    <Text variant="small" tone="secondary" style={styles.note}>
      Class reminders, vibration and App Lock are in the Android and iOS app.
    </Text>
  );
}

const styles = StyleSheet.create({
  note: { paddingHorizontal: layout.gutter - layout.cardGutter },
});
