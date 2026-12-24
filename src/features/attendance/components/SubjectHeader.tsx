import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SkyScene, type SkyMode } from '@/components/sky';
import { IconButton, PressableScale, Text } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { useTopInset } from '@/hooks/useTopInset';
import { getWeather, type Weather } from '@/lib/forecast';
import { layout, lightColors, MIN_TOUCH, spacing, useTheme, withAlpha } from '@/theme';
import type { Subject, SubjectAttendance } from '@/types';
import { comparePercent } from '../overview';
import { formatPercent } from '@/lib/percent';

interface SubjectHeaderProps {
  subject: Subject;
  attendance: SubjectAttendance;
  onBack: () => void;
  onEdit: () => void;
}

const SKY_MODES: Record<Weather, SkyMode> = { clear: 'day', unknown: 'day', cloudy: 'cloudy', rain: 'rain' };

/** Room under the text for the campus. */
const SCENE_HEIGHT = 172;
const WIDE_SCENE_HEIGHT = 120;
/** Buttons plus a one-line name. */
const TYPICAL_CONTENT = 158;

function describeStanding({ totalClasses, percentage, target }: SubjectAttendance): string {
  if (totalClasses === 0) return `No Classes Yet, Target ${target}%`;
  return `${formatPercent(percentage, target)}, ${comparePercent(percentage, target)} your ${target}% target`;
}

/** The subject under its own weather. */
export function SubjectHeader({ subject, attendance, onBack, onEdit }: SubjectHeaderProps) {
  const { colors, isDark } = useTheme();
  const { isWide, width } = useLayout();
  const topInset = useTopInset();
  // Names can take several lines, so the sky grows with the text.
  const [contentHeight, setContentHeight] = useState(TYPICAL_CONTENT);
  const height = contentHeight + (isWide ? WIDE_SCENE_HEIGHT : SCENE_HEIGHT);

  return (
    <View style={{ height }}>
      <SkyScene mode={SKY_MODES[getWeather(attendance)]} width={width} height={height} dimmed={isDark} />
      <View
        onLayout={(event) => setContentHeight(event.nativeEvent.layout.height)}
        style={[styles.content, { paddingTop: topInset, paddingHorizontal: isWide ? spacing['3xl'] : layout.gutter }]}
      >
        <View style={styles.bar}>
          <IconButton icon="chevron-back" label="Back" variant="sky" onPress={onBack} />
          <PressableScale accessibilityLabel={`Edit ${subject.name}`} onPress={onEdit} style={styles.edit}>
            <Text variant="bodySemiBold" color={colors.white}>
              Edit
            </Text>
          </PressableScale>
        </View>
        <View style={isWide ? styles.wideTitle : null}>
          <Text variant="h1" color={colors.white} heading>
            {subject.name}
          </Text>
          <Text variant="bodyMedium" color={colors.white}>
            {describeStanding(attendance)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 10 },
  bar: { flexDirection: 'row', justifyContent: 'space-between' },
  /** Dark ink in both themes, because the sky behind it never turns light. */
  edit: { minHeight: MIN_TOUCH, justifyContent: 'center', borderRadius: MIN_TOUCH / 2, paddingHorizontal: 18, backgroundColor: withAlpha(lightColors.textPrimary, 0.34) },
  /** The campus stands on the right half of a wide scene. */
  wideTitle: { maxWidth: '46%' },
});
