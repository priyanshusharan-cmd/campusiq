import React from 'react';
import { StyleSheet } from 'react-native';
import { useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

interface ChipProps {
  label: string;
  onPress: () => void;
  selected?: boolean;
  icon?: IconName;
}

/** A choice or filter. Selected chips are filled and announced as selected. */
export function Chip({ label, onPress, selected = false, icon }: ChipProps) {
  const { colors } = useTheme();
  const textColor = selected ? colors.onPrimary : colors.textPrimary;
  return (
    <PressableScale
      onPress={onPress}
      hitSlop={4}
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={[styles.chip, { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : colors.border }]}
    >
      {icon ? <Icon name={icon} size={16} color={textColor} /> : null}
      <Text variant="smallSemiBold" color={textColor}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
});
