import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { spacing, useTheme } from '@/theme';
import { Card } from './Card';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Current value, shown before the chevron. */
  value?: string;
  icon?: IconName;
  /** Replaces the icon, for subject tiles and avatars. */
  leading?: React.ReactNode;
  /** Replaces the value and chevron, for switches and small buttons. */
  trailing?: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  /** Replaces the spoken text, such as when a compact time needs its AM or PM. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  destructive?: boolean;
  subtitleTone?: 'secondary' | 'danger';
}

export function ListRow({ title, subtitle, value, icon, leading, trailing, onPress, onLongPress, accessibilityLabel, accessibilityHint, destructive = false, subtitleTone = 'secondary' }: ListRowProps) {
  const { colors } = useTheme();
  const interactive = Boolean(onPress ?? onLongPress);
  const content = (
    <>
      {leading ?? (icon ? <Icon name={icon} size={23} color={destructive ? colors.danger : colors.primary} /> : null)}
      <View style={styles.text}>
        <Text variant="bodyMedium" tone={destructive ? 'danger' : 'primary'}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="small" tone={subtitleTone}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ?? (
        <>
          {value ? (
            <Text variant="body" tone="secondary" tabular style={styles.value}>
              {value}
            </Text>
          ) : null}
          {onPress && !destructive ? <Icon name="chevron-forward" size={18} color={colors.textTertiary} /> : null}
        </>
      )}
    </>
  );

  if (!interactive) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [title, value, subtitle].filter(Boolean).join(', ')}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, pressed ? { backgroundColor: colors.surfacePressed } : null]}
    >
      {content}
    </Pressable>
  );
}

/** A card of rows with hairlines between them. */
export function RowGroup({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const rows = React.Children.toArray(children);

  return (
    <Card padding={0}>
      {rows.map((row, index) => (
        <View key={React.isValidElement(row) ? row.key : index}>
          {index > 0 ? <View style={[styles.divider, { backgroundColor: colors.divider }]} /> : null}
          {row}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingVertical: 10, paddingHorizontal: spacing.lg },
  text: { flex: 1, minWidth: 0, gap: 1 },
  value: { flexShrink: 1, textAlign: 'right' },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: spacing.lg },
});
