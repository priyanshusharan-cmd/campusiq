import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SkyScene, type SkyMode } from '@/components/sky';
import { Avatar, IconButton, PressableScale, Text } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { useTopInset } from '@/hooks/useTopInset';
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
}

/** Room under the headline for the campus and the sun's path. */
const SCENE_HEIGHT = 234;
const WIDE_HEIGHT = 340;
/** Date bar plus a two-line headline. Shorter headlines keep the same sky, so the page does not jump. */
const TYPICAL_CONTENT = 206;

/** The day as a landscape, with the one line a student needs on top of it. */
export function SkyHeader({ mode, headline, date, sun, profile, onOpenMenu, onAdd }: SkyHeaderProps) {
  const { colors, isDark } = useTheme();
  const { isWide, width } = useLayout();
  const topInset = useTopInset();
  // The headline wraps and grows with the student's text size, so the scene starts where it ends.
  const [contentHeight, setContentHeight] = useState(TYPICAL_CONTENT);
  const height = isWide ? WIDE_HEIGHT : Math.max(contentHeight, TYPICAL_CONTENT) + SCENE_HEIGHT;

  return (
    <View style={{ height }}>
      <SkyScene mode={mode} width={width} height={height} sun={sun?.sun} stops={sun?.stops} dimmed={isDark && mode !== 'night'} />
      <View onLayout={(event) => setContentHeight(event.nativeEvent.layout.height)} style={{ paddingTop: topInset, paddingHorizontal: isWide ? spacing['3xl'] : layout.gutter }}>
        <View style={styles.bar}>
          <Text variant="bodySemiBold" color={colors.white} style={styles.date} numberOfLines={1}>
            {date}
          </Text>
          <IconButton icon="add" label="Add a class, subject or deadline" variant={mode === 'night' ? 'nightSky' : 'sky'} onPress={onAdd} />
          {isWide ? null : (
            <PressableScale accessibilityLabel="Menu and profile" onPress={onOpenMenu} style={styles.avatar}>
              <Avatar name={profile.name} uri={profile.avatarUri} size={MIN_TOUCH} onSky />
            </PressableScale>
          )}
        </View>
        <View style={[styles.headline, isWide ? styles.wideHeadline : null]}>
          <Text variant="hero" color={colors.white} heading numberOfLines={3}>
            {headline.title}
          </Text>
          <Text variant="bodyMedium" color={colors.white} style={styles.detail}>
            {headline.detail}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  date: { flex: 1 },
  avatar: { width: MIN_TOUCH, height: MIN_TOUCH },
  headline: { marginTop: 14 },
  wideHeadline: { maxWidth: '44%' },
  detail: { marginTop: 4 },
});
