import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { radius, spacing, useTheme } from '@/theme';
import { afterSheetCloses } from '@/utils/afterSheetCloses';
import { Icon, type IconName } from './Icon';
import { Sheet } from './Sheet';
import { Text } from './Text';

export interface MenuAction {
  label: string;
  description?: string;
  icon: IconName;
  destructive?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

interface ActionMenuProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  message?: string;
  actions: readonly MenuAction[];
}

/** Any number of actions, on every platform. Destructive actions go last. */
export function ActionMenu({ visible, onClose, title, message, actions }: ActionMenuProps) {
  const { colors } = useTheme();
  return (
    <Sheet visible={visible} onClose={onClose} title={title} message={message}>
      <View style={styles.actions}>
        {actions.map((action) => (
          <Pressable
            key={action.label}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            accessibilityHint={action.description}
            accessibilityState={{ disabled: action.disabled }}
            disabled={action.disabled}
            onPress={() => {
              onClose();
              void afterSheetCloses().then(action.onPress);
            }}
            style={({ pressed }) => [styles.action, pressed ? { backgroundColor: colors.surfacePressed } : null, action.disabled ? styles.disabled : null]}
          >
            <Icon name={action.icon} size={23} color={action.destructive ? colors.danger : colors.primary} />
            <View style={styles.text}>
              <Text variant="bodyMedium" tone={action.destructive ? 'danger' : 'primary'}>
                {action.label}
              </Text>
              {action.description ? (
                <Text variant="small" tone="secondary">
                  {action.description}
                </Text>
              ) : null}
            </View>
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  actions: { marginHorizontal: -spacing.sm },
  action: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.lg },
  text: { flex: 1, gap: 1 },
  disabled: { opacity: 0.45 },
});
