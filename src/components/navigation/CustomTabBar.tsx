import { useRouter, type Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useLayout } from '@/hooks/useLayout';
import { layout, useTheme } from '@/theme';
import { triggerHaptic } from '@/utils/haptics';
import { askAction, attendanceTab, gradesTab, homeTab, timetableTab, type Destination } from './destinations';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

interface TabItemProps {
  destination: Destination;
  active: boolean;
  role: 'tab' | 'button';
  onPress: () => void;
}

function TabItem({ destination, active, role, onPress }: TabItemProps) {
  const { colors } = useTheme();
  const color = active ? colors.primary : colors.textSecondary;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={destination.label}
      accessibilityState={role === 'tab' ? { selected: active } : undefined}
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

/** Tab routes by name, in display order. "Ask" sits in the middle and opens over the current tab. */
const TABS: readonly (readonly [routeName: string, destination: Destination])[] = [
  ['index', homeTab],
  ['schedule', timetableTab],
  ['attendance', attendanceTab],
  ['gpa', gradesTab],
];

export function CustomTabBar({ state, navigation }: TabBarProps) {
  const { colors } = useTheme();
  const { isWide } = useLayout();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  if (isWide) return null;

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
    <TabItem key={routeName} destination={destination} active={routeName === activeName} role="tab" onPress={() => openTab(routeName)} />
  ));
  items.splice(2, 0, <TabItem key="ask" destination={askAction} active={false} role="button" onPress={() => router.push('/campus-ai')} />);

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
