import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '@/components/ui';
import { toTimeText, type MinuteRange } from '@/features/classes/classTime';
import { formatShortTime } from '@/lib/dateUtils';
import { layout, maxFontScale } from '@/theme';
import type { TimeSlot } from '@/types';
import type { DaySchedule, ScheduledClass } from '../daySchedule';
import { getHourHeight, getHourMarks, getTimelineSpan, isFreeAt, placeClasses } from '../timelineLayout';
import { ClassBlock } from './ClassBlock';
import { DaylightRail, RAIL_WIDTH } from './DaylightRail';
import { FreeSlots } from './FreeSlots';
import { NowSun } from './NowSun';

interface DayTimelineProps {
  day: DaySchedule;
  collegeHours: TimeSlot;
  now: Date;
  onPressClass: (item: ScheduledClass) => void;
  onPressFree: (slot: MinuteRange) => void;
}

const LABEL_WIDTH = 46;
const RAIL_LEFT = 58;
const BLOCKS_LEFT = 74;
/** Space above and below a block. */
const BLOCK_INSET = 3;
const LANE_GAP = 6;
const SUN_SIZE = 36;
/** The "Now" label needs this many free points above and below. */
const NOW_LABEL_REACH = 14;

/** One day from its first class to its last, beside the daylight. Runs from edge to edge. */
export function DayTimeline({ day, collegeHours, now, onPressClass, onPressFree }: DayTimelineProps) {
  const { fontScale } = useWindowDimensions();
  const placed = placeClasses(day.classes, ({ entry }) => entry, collegeHours);
  const span = getTimelineSpan(day.classes.map(({ entry }) => entry), collegeHours, day.isToday ? now : null);
  const scale = (getHourHeight(placed) * Math.min(Math.max(fontScale, 1), maxFontScale)) / 60;
  const height = (span.window.end - span.window.start) * scale;
  const place = (minute: number) => (minute - span.window.start) * scale;

  const reach = NOW_LABEL_REACH / scale;
  const showsNowLabel = span.now !== null && [span.now - reach, span.now, span.now + reach].every((minute) => isFreeAt(minute, placed));

  return (
    <View style={[styles.timeline, { height: height + BLOCK_INSET * 2 }]}>
      {getHourMarks(span.window).map((minute) => (
        <Text key={minute} variant="smallMedium" tone="secondary" align="right" tabular maxFontSizeMultiplier={1.15} style={[styles.hour, { top: place(minute) - 7 }]}>
          {formatShortTime(toTimeText(minute))}
        </Text>
      ))}
      <View style={styles.rail}>
        <DaylightRail window={span.window} height={height} />
      </View>
      <View style={styles.blocks}>
        <FreeSlots taken={placed} window={span.window} scale={scale} onPress={onPressFree} labels={{ now: span.now }} />
        {placed.map(({ item, start, end, lane, lanes }) => (
          <View key={item.entry.id} style={[styles.place, { top: place(start) + BLOCK_INSET, left: `${(lane / lanes) * 100}%`, width: `${100 / lanes}%`, paddingRight: lane < lanes - 1 ? LANE_GAP : 0 }]}>
            <ClassBlock item={item} isToday={day.isToday} height={(end - start) * scale - BLOCK_INSET * 2} isNarrow={lanes > 1} onPress={() => onPressClass(item)} />
          </View>
        ))}
      </View>
      {span.now !== null ? (
        <View style={[styles.now, { top: place(span.now) + BLOCK_INSET - SUN_SIZE / 2 }]}>
          <NowSun size={SUN_SIZE} />
          {showsNowLabel ? (
            <Text variant="smallSemiBold" maxFontSizeMultiplier={1.2}>
              Now, {formatShortTime(toTimeText(span.now))}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  timeline: { marginTop: 4 },
  hour: { position: 'absolute', left: 0, width: LABEL_WIDTH },
  rail: { position: 'absolute', left: RAIL_LEFT, top: BLOCK_INSET },
  blocks: { position: 'absolute', left: BLOCKS_LEFT, right: layout.gutter, top: 0, bottom: 0 },
  place: { position: 'absolute' },
  now: { position: 'absolute', left: RAIL_LEFT + RAIL_WIDTH / 2 - SUN_SIZE / 2, flexDirection: 'row', alignItems: 'center', gap: 6, pointerEvents: 'none' },
});
