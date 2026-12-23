import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { radius, readableOn, spacing, useTheme } from '@/theme';
import { FieldFrame, fieldStyles } from './FieldFrame';

const ICON_GROUPS: readonly { title: string; icons: readonly IconName[] }[] = [
  { title: 'Subjects', icons: ['book', 'library', 'planet', 'flask', 'beaker', 'earth', 'extension-puzzle', 'school', 'calculator', 'language', 'leaf'] },
  { title: 'Technology', icons: ['code-slash', 'layers', 'hardware-chip', 'server', 'settings', 'phone-portrait', 'laptop', 'desktop', 'wifi', 'game-controller', 'bug', 'terminal'] },
  { title: 'Business', icons: ['trending-up', 'briefcase', 'bar-chart', 'pie-chart', 'cash', 'card', 'wallet', 'business'] },
  { title: 'Arts', icons: ['color-palette', 'brush', 'color-wand', 'camera', 'musical-notes', 'image'] },
  { title: 'Sports', icons: ['bicycle', 'football', 'basketball', 'fitness', 'tennisball', 'walk'] },
  { title: 'More', icons: ['shield-checkmark', 'bulb', 'compass', 'construct', 'hammer', 'key', 'magnet', 'map', 'megaphone', 'mic', 'paper-plane', 'pin', 'rocket', 'star', 'timer', 'trophy'] },
];

const readable = (icon: string) => icon.replace(/-/g, ' ');

interface IconPickerProps {
  label?: string;
  /** Empty means "use the subject's artwork". */
  value: string;
  onChange: (icon: string) => void;
  /** The subject's colour, used for the selected icon. */
  selectedColor: string;
  /** Shown in the field when nothing is picked. */
  preview?: React.ReactNode;
}

export function IconPicker({ label = 'Icon', value, onChange, selectedColor, preview }: IconPickerProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const pick = (icon: string) => {
    onChange(icon);
    setOpen(false);
  };

  return (
    <FieldFrame label={label}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value ? readable(value) : 'subject artwork'}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [fieldStyles.box, { backgroundColor: pressed ? colors.surfacePressed : colors.surface, borderColor: colors.border }]}
      >
        {preview}
        <Text style={styles.value}>{value ? 'Change icon' : 'Artwork chosen for you'}</Text>
        <Icon name="chevron-forward" size={20} />
      </Pressable>

      <Sheet visible={open} onClose={() => setOpen(false)} title="Choose an icon" message="Without an icon, the subject keeps its own artwork.">
        <Pressable accessibilityRole="button" onPress={() => pick('')} style={({ pressed }) => [styles.artwork, { backgroundColor: value ? (pressed ? colors.surfacePressed : colors.surfaceMuted) : colors.primarySoft }]}>
          <Text variant="bodyMedium">Use artwork</Text>
          {value ? null : <Icon name="checkmark" color={colors.onPrimarySoft} />}
        </Pressable>
        {ICON_GROUPS.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text variant="smallSemiBold" tone="secondary">
              {group.title}
            </Text>
            <View style={styles.grid}>
              {group.icons.map((icon) => {
                const selected = icon === value;
                return (
                  <Pressable
                    key={icon}
                    accessibilityRole="button"
                    accessibilityLabel={readable(icon)}
                    aria-selected={selected}
                    onPress={() => pick(icon)}
                    style={({ pressed }) => [styles.icon, { backgroundColor: selected ? selectedColor : pressed ? colors.border : colors.surfaceMuted }]}
                  >
                    <Icon name={icon} size={24} color={selected ? readableOn(selectedColor) : colors.textPrimary} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </Sheet>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  value: { flex: 1 },
  artwork: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 50, borderRadius: radius.lg, paddingHorizontal: spacing.lg },
  group: { gap: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  icon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
