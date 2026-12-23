import React from 'react';
import { Platform, StyleSheet, Switch, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { spacing, useTheme } from '@/theme';

interface SwitchRowProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

export function SwitchRow({ title, subtitle, icon, value, onChange, disabled = false }: SwitchRowProps) {
  const { colors } = useTheme();
  // The web switch ignores thumbColor while it is on.
  const webThumb = Platform.OS === 'web' ? { activeThumbColor: colors.onPrimary } : null;
  return (
    <View style={styles.row}>
      {icon ? <Icon name={icon} size={23} color={colors.primary} /> : null}
      <View style={styles.text}>
        <Text variant="bodyMedium" tone={disabled ? 'secondary' : 'primary'}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="small" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Switch
        accessibilityLabel={title}
        accessibilityHint={subtitle}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={value ? colors.onPrimary : colors.white}
        ios_backgroundColor={colors.border}
        {...webThumb}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingVertical: 10, paddingHorizontal: spacing.lg },
  text: { flex: 1, minWidth: 0, gap: 1 },
});
