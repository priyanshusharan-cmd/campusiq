import { usePathname, useRouter, type Href } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useProfileStore } from '@/stores/useProfileStore';
import { layout, radius, spacing, useTheme } from '@/theme';
import { askAction, attendanceTab, gradesTab, homeTab, secondaryDestinations, timetableTab, type Destination } from './destinations';

const main: readonly Destination[] = [homeTab, timetableTab, attendanceTab, gradesTab, askAction];
const settings: Destination = { label: 'More and settings', href: '/more', icon: 'settings-outline', activeIcon: 'settings' };

const isActive = (pathname: string, href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

function NavItem({ destination }: { destination: Destination }) {
  const { colors } = useTheme();
  const router = useRouter();
  const active = isActive(usePathname(), destination.href);
  const color = active ? colors.onPrimarySoft : colors.textPrimary;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityState={{ selected: active }}
      onPress={() => router.navigate(destination.href as Href)}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.item,
        { backgroundColor: active ? colors.primarySoft : pressed || hovered ? colors.surfacePressed : 'transparent' },
      ]}
    >
      <Icon name={active ? destination.activeIcon : destination.icon} size={21} color={active ? color : colors.textSecondary} />
      <Text variant={active ? 'bodySemiBold' : 'bodyMedium'} color={color} numberOfLines={1}>
        {destination.label}
      </Text>
    </Pressable>
  );
}

/** Permanent navigation for the desktop web layout. Everything in the phone menu is reachable here. */
export function SideNav() {
  const { colors } = useTheme();
  const router = useRouter();
  const profile = useProfileStore((s) => s.profile);

  return (
    <View role="navigation" accessibilityLabel="Main" style={[styles.nav, { backgroundColor: colors.surface, borderRightColor: colors.divider }]}>
      <Text variant="h2" style={styles.brand}>
        CampusIQ
      </Text>
      <ScrollView contentContainerStyle={styles.items}>
        {main.map((destination) => (
          <NavItem key={destination.href} destination={destination} />
        ))}
        <View style={[styles.divider, { backgroundColor: colors.divider }]} />
        {secondaryDestinations.map((destination) => (
          <NavItem key={destination.href} destination={destination} />
        ))}
        <NavItem destination={settings} />
      </ScrollView>
      <Pressable accessibilityRole="link" accessibilityLabel="Profile" onPress={() => router.navigate('/profile')} style={({ pressed }) => [styles.profile, { backgroundColor: pressed ? colors.surfacePressed : colors.bg }]}>
        <Avatar name={profile?.name} uri={profile?.avatarUri} size={36} />
        <Text variant="bodySemiBold" numberOfLines={1} style={styles.profileName}>
          {profile?.name || 'Your profile'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { width: layout.sideNavWidth, borderRightWidth: 1, paddingVertical: spacing.xl, paddingHorizontal: spacing.md },
  brand: { paddingHorizontal: spacing.md, paddingBottom: spacing.lg },
  items: { gap: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radius.full },
  divider: { height: 1, marginVertical: spacing.md, marginHorizontal: spacing.md },
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.sm, borderRadius: radius.full, marginTop: spacing.md },
  profileName: { flex: 1 },
});
