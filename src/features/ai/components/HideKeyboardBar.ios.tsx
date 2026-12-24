import React from 'react';
import { InputAccessoryView, Keyboard, StyleSheet, View } from 'react-native';
import { IconButton } from '@/components/ui';
import { useTheme } from '@/theme';

export const KEYBOARD_BAR_ID = 'campusiq-chat-keyboard';

/** Return starts a new line in the chat, so putting the keyboard away needs its own button. */
export function HideKeyboardBar() {
  const { colors } = useTheme();
  return (
    <InputAccessoryView nativeID={KEYBOARD_BAR_ID} backgroundColor={colors.surface}>
      <View style={styles.bar}>
        <IconButton icon="chevron-down" label="Hide Keyboard" onPress={Keyboard.dismiss} />
      </View>
    </InputAccessoryView>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'flex-end' },
});
