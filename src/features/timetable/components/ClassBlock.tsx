import React from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { WeatherIcon } from '@/components/sky';
import { ButtonLabel, Icon, statusLooks, Text } from '@/components/ui';
import { formatTimeRange } from '@/lib/classTime';
import { useLayout } from '@/hooks/useLayout';
import { getWeather, type Weather } from '@/lib/forecast';
import { maxFontScale, mix, radius, spacing, useTheme, type ThemeColors } from '@/theme';
import { describeClassNote, describeClassState, type ScheduledClass } from '../daySchedule';

interface ClassBlockProps {
  item: ScheduledClass;
  isToday: boolean;
  height: number;
  /** Shares its row with an overlapping class. */
  isNarrow: boolean;
  onPress: () => void;
}

/** Heights at normal text size from which the note fits under the name, and a name may take two lines. */
const ROOM_FOR_NOTE = 41;
const ROOM_FOR_LONG_NAME = 63;
/** On narrower screens the subject's name needs the icon's space, and the note says the same. */
const ROOM_FOR_WEATHER = 350;

/** The outlook tints the block, and its text darkens to match. Finished classes are grey. */
function getTint(colors: ThemeColors, weather: Weather | null, isWide: boolean): { background: string; text: string } {
  const darken = (color: string) => mix(color, colors.textPrimary, 0.35);
  switch (weather) {
    case null:
      // On laptops the timeline sits on a white card, on phones on the page itself.
      return { background: isWide ? colors.surfaceMuted : colors.surface, text: colors.textSecondary };
    case 'rain':
      return { background: mix(colors.surface, colors.rain, 0.24), text: darken(colors.danger) };
    case 'cloudy':
      return { background: colors.warningSoft, text: darken(colors.warning) };
    default:
      return { background: colors.primarySoft, text: darken(colors.onPrimarySoft) };
  }
}

/** One class on the timeline: its name, one line about it, and the outlook. */
export function ClassBlock({ item, isToday, height, isNarrow, onPress }: ClassBlockProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { isWide, width } = useLayout();
  const { entry, moment, status, attendance } = item;
  const isSettled = status !== undefined || moment === 'past';
  const weather = isSettled || !attendance ? null : getWeather(attendance);
  const { background, text } = getTint(colors, isSettled ? null : (weather ?? 'unknown'), isWide);
  const waitsForMark = !status && moment === 'past' && isToday;
  const room = height / Math.min(Math.max(fontScale, 1), maxFontScale);
  const hasNote = room >= ROOM_FOR_NOTE;
  const showsTrailing = hasNote && !isNarrow;
  const showsWeather = showsTrailing && width >= ROOM_FOR_WEATHER;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[entry.subjectName, formatTimeRange(entry), entry.type === 'lab' ? 'lab' : null, entry.room, describeClassState(item, isToday)].filter(Boolean).join(', ')}
      accessibilityHint="Mark attendance, edit or delete"
      onPress={onPress}
      style={({ pressed }) => [styles.block, isNarrow ? styles.narrow : null, { height, backgroundColor: background }, pressed ? styles.pressed : null]}
    >
      <View style={styles.text}>
        <Text variant={hasNote ? 'button' : 'smallSemiBold'} color={text} numberOfLines={room >= ROOM_FOR_LONG_NAME ? 2 : 1}>
          {entry.subjectName}
        </Text>
        {hasNote ? (
          <Text variant="small" color={text} numberOfLines={1}>
            {describeClassNote(item, isToday)}
          </Text>
        ) : null}
      </View>
      {showsTrailing && waitsForMark ? <ButtonLabel>Mark</ButtonLabel> : null}
      {showsTrailing && isSettled && !waitsForMark ? <Icon name={statusLooks[status ?? 'assumed'].icon} size={24} color={text} /> : null}
      {showsWeather && weather ? <WeatherIcon weather={weather} size={34} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  block: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.lg, borderCurve: 'continuous', paddingLeft: spacing.lg, paddingRight: spacing.md, overflow: 'hidden' },
  narrow: { paddingLeft: 10, paddingRight: spacing.sm },
  text: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.7 },
});
