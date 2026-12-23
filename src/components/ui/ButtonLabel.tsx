import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing, useTheme } from '@/theme';
import { Text } from './Text';

/** The look of a small button, for a word inside a row that is pressed as a whole. */
export function ButtonLabel({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: colors.primarySoft }]}>
      <Text variant="buttonSmall" color={colors.onPrimarySoft}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: 999 },
});
