import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { toTimeText, type MinuteRange } from '@/lib/classTime';
import { useLayout } from '@/hooks/useLayout';
import { formatShortTime } from '@/lib/dateUtils';
import { useActiveSubjects } from '@/stores';
import { mix, spacing, useTheme } from '@/theme';
import type { TimeSlot } from '@/types';
import type { DaySchedule, ScheduledClass } from '../daySchedule';
import { getShortLabels } from '../subjectLabels';
import { getHourMarks, getTimelineSpan, placeClasses } from '../timelineLayout';
import { FreeSlots } from './FreeSlots';
import type { FreeTime } from './FreeTimeMenu';
import { NowSun } from './NowSun';
import { Panel } from './Panel';
import { WeekBlock } from './WeekBlock';
import { WeekHeader } from './WeekHeader';

interface WeekGridProps {
  days: readonly DaySchedule[];
  collegeHours: TimeSlot;
  now: Date;
  onOpenDay: (date: string) => void;
  onPressClass: (item: ScheduledClass) => void;
  onPressFree: (slot: FreeTime) => void;
}

const HOUR_HEIGHT = { phone: 56, wide: 72 };
const LABEL_WIDTH = 38;
const COLUMN_GAP = 4;
const BLOCK_INSET = 2;
const SUN_SIZE = 24;

/** The whole week at a glance, with today picked out. */
export function WeekGrid({ days, collegeHours, now, onOpenDay, onPressClass, onPressFree }: WeekGridProps) {
  const { colors } = useTheme();
  const { isWide } = useLayout();
  const labels = getShortLabels(useActiveSubjects());
  const hasToday = days.some(({ isToday }) => isToday);
  const { window, now: nowMinute } = getTimelineSpan(days.flatMap(({ classes }) => classes.map(({ entry }) => entry)), collegeHours, hasToday ? now : null);
  const scale = (isWide ? HOUR_HEIGHT.wide : HOUR_HEIGHT.phone) / 60;
  const place = (minute: number) => (minute - window.start) * scale;

  const renderColumn = (day: DaySchedule) => {
    const { date, isToday, event } = day;
    const placed = placeClasses(day.classes, ({ entry }) => entry, collegeHours);
    const background = isToday ? mix(colors.surface, colors.primarySoft, 0.75) : event ? (isWide ? colors.surfaceMuted : colors.surface) : 'transparent';
    return (
      <View key={date} style={[styles.column, { backgroundColor: background }]}>
        {event ? null : <FreeSlots taken={placed} window={window} scale={scale} onPress={(slot: MinuteRange) => onPressFree({ date, ...slot })} pointerOnly />}
        {placed.map(({ item, start, end, lane, lanes }) => (
          <View key={item.entry.id} style={[styles.place, { top: place(start) + BLOCK_INSET, left: `${(lane / lanes) * 100}%`, width: `${100 / lanes}%` }]}>
            <WeekBlock item={item} shortLabel={labels.get(item.entry.subjectId) ?? item.entry.subjectShortName} isToday={isToday} height={(end - start) * scale - BLOCK_INSET * 2} isRoomy={isWide && lanes === 1} onPress={() => onPressClass(item)} />
          </View>
        ))}
        {isToday && nowMinute !== null ? (
          <View style={[styles.now, { top: place(nowMinute) - SUN_SIZE / 2 }]}>
            <NowSun size={SUN_SIZE} />
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <Panel phoneStyle={styles.phone}>
      <View style={styles.headers}>
        {days.map((day) => (
          <WeekHeader key={day.date} day={day} isRoomy={isWide} onPress={() => onOpenDay(day.date)} />
        ))}
      </View>
      <View style={[styles.grid, { height: place(window.end) }]}>
        {getHourMarks(window)
          .slice(0, -1)
          .map((minute) => (
            <View key={minute} style={[styles.hour, { top: place(minute), borderTopColor: colors.divider }]}>
              <Text variant="caption" tone="secondary" align="center" tabular maxFontSizeMultiplier={1.1} style={styles.hourLabel}>
                {formatShortTime(toTimeText(minute)).replace(':00', '')}
              </Text>
            </View>
          ))}
        {days.map(renderColumn)}
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  phone: { paddingLeft: spacing.sm, paddingRight: spacing.md },
  headers: { flexDirection: 'row', gap: COLUMN_GAP, paddingLeft: LABEL_WIDTH, paddingBottom: 6 },
  grid: { flexDirection: 'row', gap: COLUMN_GAP, paddingLeft: LABEL_WIDTH },
  hour: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, pointerEvents: 'none' },
  hourLabel: { width: 30, marginTop: 4 },
  column: { flex: 1, minWidth: 0, borderRadius: 14, borderCurve: 'continuous' },
  place: { position: 'absolute' },
  now: { position: 'absolute', left: -SUN_SIZE / 2 - COLUMN_GAP / 2, pointerEvents: 'none' },
});
