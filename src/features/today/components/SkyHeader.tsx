import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { SkyMode } from '@/components/sky';
import { Avatar, IconButton, PressableScale, Text } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { useTopInset } from '@/hooks/useTopInset';
import { layout, MIN_TOUCH, spacing, useTheme } from '@/theme';
import type { Headline } from '../dayHeadline';

interface SkyHeaderProps {
  mode: SkyMode;
  headline: Headline;
  date: string;
  /** Height of the sky, from getSkyHeight. */
  height: number;
  /** The landscape, when it scrolls along with the headline. */
  picture?: React.ReactNode;
  profile: { name?: string; avatarUri?: string };
  onMeasure: (contentHeight: number) => void;
  onOpenMenu: () => void;
  onAdd: () => void;
}

/** Room under the headline for the campus and the sun's path. */
const SCENE_HEIGHT = 234;
const WIDE_HEIGHT = 330;
/** Date bar plus a two-line headline. Shorter headlines keep the same sky, so the page does not jump. */
export const TYPICAL_CONTENT = 206;

/** The headline wraps and grows with the student's text size, so the scene starts where it ends. */
export const getSkyHeight = (isWide: boolean, contentHeight: number) => (isWide ? WIDE_HEIGHT : Math.max(contentHeight, TYPICAL_CONTENT) + SCENE_HEIGHT);

/** The one line a student needs, over the sky. */
export function SkyHeader({ mode, headline, date, height, picture, profile, onMeasure, onOpenMenu, onAdd }: SkyHeaderProps) {
  const { colors } = useTheme();
  const { isWide } = useLayout();
  const topInset = useTopInset();

  return (
    <View style={{ height }}>
      {picture}
      <View onLayout={(event) => onMeasure(event.nativeEvent.layout.height)} style={{ paddingTop: topInset, paddingHorizontal: isWide ? spacing['3xl'] : layout.gutter }}>
        <View style={styles.bar}>
          <Text variant="bodySemiBold" color={colors.white} style={styles.date} numberOfLines={1}>
            {date}
          </Text>
          <IconButton icon="add" label="Add a Class, Subject or Marks" variant={mode === 'night' ? 'nightSky' : 'sky'} onPress={onAdd} />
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
