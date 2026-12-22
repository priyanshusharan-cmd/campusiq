import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { spacing, useTheme } from '@/theme';
import { Icon } from './Icon';
import { Text } from './Text';

interface DisclosureProps {
  title: string;
  children: React.ReactNode;
  /** Controlled mode, for "expand all". */
  open?: boolean;
  onToggle?: (open: boolean) => void;
}

/** A heading that shows and hides its content. */
export function Disclosure({ title, children, open: controlled, onToggle }: DisclosureProps) {
  const { colors } = useTheme();
  const [uncontrolled, setUncontrolled] = useState(false);
  const open = controlled ?? uncontrolled;

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => {
          setUncontrolled(!open);
          onToggle?.(!open);
        }}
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
