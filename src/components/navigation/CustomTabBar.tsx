import type { Tabs } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useKeyboardOpen } from '@/hooks/useKeyboardOpen';
import { useLayout } from '@/hooks/useLayout';
import { layout, useTheme } from '@/theme';
import { triggerHaptic } from '@/utils/haptics';
import { askTab, attendanceTab, gradesTab, homeTab, timetableTab, type Destination } from './destinations';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

interface TabItemProps {
  destination: Destination;
  active: boolean;
  onPress: () => void;
}

function TabItem({ destination, active, onPress }: TabItemProps) {
  const { colors } = useTheme();
  const color = active ? colors.primary : colors.textSecondary;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={destination.label}
      aria-selected={active}
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed ? styles.pressed : null]}
    >
      <Icon name={active ? destination.activeIcon : destination.icon} size={24} color={color} />
      <Text variant={active ? 'captionBold' : 'caption'} color={color} numberOfLines={1} maxFontSizeMultiplier={1.15} style={styles.label}>
        {destination.label}
      </Text>
    </Pressable>
  );
}

/** Tab routes by name, in display order. */
const TABS: readonly (readonly [routeName: string, destination: Destination])[] = [
  ['index', homeTab],
  ['schedule', timetableTab],
  ['campus-ai', askTab],
  ['attendance', attendanceTab],
  ['gpa', gradesTab],
];

export function CustomTabBar({ state, navigation }: TabBarProps) {
  const { colors } = useTheme();
  const { isWide } = useLayout();
  const insets = useSafeAreaInsets();
  const isKeyboardOpen = useKeyboardOpen();
  // Android lifts the whole window above the keyboard, where the bar would take the room a chat needs.
  if (isWide || (isKeyboardOpen && Platform.OS === 'android')) return null;

  const activeName = state.routes[state.index]?.name;
  const openTab = (routeName: string) => {
    const route = state.routes.find((candidate) => candidate.name === routeName);
    if (!route) return;
    const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (routeName === activeName || event.defaultPrevented) return;
    triggerHaptic('selection');
    navigation.navigate(routeName);
  };
  const items = TABS.map(([routeName, destination]) => (
    <TabItem key={routeName} destination={destination} active={routeName === activeName} onPress={() => openTab(routeName)} />
  ));

  return (
    <View role="tablist" style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.divider, paddingBottom: Math.max(insets.bottom - 8, 14) }]}>
      {items}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 5 },
  item: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { letterSpacing: -0.2 },
  pressed: { opacity: 0.6 },
});
