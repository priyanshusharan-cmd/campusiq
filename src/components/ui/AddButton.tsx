import React from 'react';
import { StyleSheet } from 'react-native';
import { useTheme } from '@/theme';
import { IconButton } from './IconButton';

interface AddButtonProps {
  /** What it adds, for screen readers: "Add a class". */
  label: string;
  onPress: () => void;
}

/** The plus at the top of a screen. The same everywhere, so it needs no words. */
export function AddButton({ label, onPress }: AddButtonProps) {
  const { colors } = useTheme();
  return <IconButton icon="add" label={label} color={colors.onPrimary} onPress={onPress} style={[styles.button, { backgroundColor: colors.primary }]} />;
}

const styles = StyleSheet.create({
  button: { alignSelf: 'center' },
});
