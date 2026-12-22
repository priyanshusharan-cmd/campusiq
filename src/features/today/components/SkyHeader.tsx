import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SkyScene, type SkyMode } from '@/components/sky';
import { Avatar, IconButton, PressableScale, Text } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { layout, MIN_TOUCH, spacing, useTheme } from '@/theme';
import type { Headline, SunPosition } from '../dayHeadline';

interface SkyHeaderProps {
  mode: SkyMode;
  headline: Headline;
  date: string;
  sun: SunPosition | null;
  profile: { name?: string; avatarUri?: string };
  onOpenMenu: () => void;
  onAdd: () => void;
  onOpenProfile: () => void;
}

/** Room under the headline for the campus and the sun's path. */
const SCENE_HEIGHT = 210;
/** Bar plus a two-line headline, used until the real height is measured. */
const TYPICAL_CONTENT = 160;
const WIDE_HEIGHT = 340;

/** The day as a landscape, with the one line a student needs on top of it. */
export function SkyHeader({ mode, headline, date, sun, profile, onOpenMenu, onAdd, onOpenProfile }: SkyHeaderProps) {
  const { isDark } = useTheme();
  const { isWide, width } = useLayout();
  const insets = useSafeAreaInsets();
  // The headline wraps and grows with the student's text size, so the scene starts where it ends.
  const [contentHeight, setContentHeight] = useState(insets.top + TYPICAL_CONTENT);
  const height = isWide ? WIDE_HEIGHT : contentHeight + SCENE_HEIGHT;

  return (
    <View style={{ height }}>
      <SkyScene mode={mode} width={width} height={height} sun={sun?.sun} stops={sun?.stops} dimmed={isDark && mode !== 'night'} />
      <View onLayout={(event) => setContentHeight(event.nativeEvent.layout.height)} style={[styles.content, isWide ? styles.wide : { paddingTop: insets.top + spacing.sm, paddingHorizontal: layout.gutter }]}>
        <View style={styles.bar}>
          {isWide ? null : <IconButton icon="menu" label="Open menu" variant="sky" onPress={onOpenMenu} />}
          <Text variant="bodySemiBold" color="#FFFFFF" style={styles.date} numberOfLines={1}>
            {date}
          </Text>
          <IconButton icon="add" label="Add a class, subject or deadline" variant="sky" onPress={onAdd} />
          {isWide ? null : (
            <PressableScale accessibilityLabel="Your profile" onPress={onOpenProfile} style={styles.avatar}>
              <Avatar name={profile.name} uri={profile.avatarUri} size={38} />
            </PressableScale>
          )}
        </View>
        <View style={isWide ? styles.wideHeadline : null}>
          <Text variant="hero" color="#FFFFFF" heading numberOfLines={3}>
            {headline.title}
          </Text>
          <Text variant="bodySemiBold" color="#FFFFFF" style={styles.detail}>
            {headline.detail}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm },
  wide: { paddingTop: spacing['2xl'], paddingHorizontal: spacing['3xl'] },
  wideHeadline: { maxWidth: '44%' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  date: { flex: 1, paddingLeft: 4 },
  avatar: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  detail: { marginTop: 4 },
});
