import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { spacing, useTheme } from '@/theme';
import { Icon } from './Icon';
import { Text } from './Text';

interface DisclosureProps {
  title: string;
  children: React.ReactNode;
}

/** A heading that shows and hides its content. */
export function Disclosure({ title, children }: DisclosureProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => [styles.header, pressed ? { backgroundColor: colors.surfacePressed } : null]}
      >
        <Text variant="bodySemiBold" style={styles.title}>
          {title}
        </Text>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={20} />
      </Pressable>
      {open ? <View style={styles.content}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 54, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  title: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.sm },
});
