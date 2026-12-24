import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SegmentedControl } from '@/components/form';
import { IconButton } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';

export type TimetableView = 'day' | 'week' | 'month';

const VIEWS: readonly { value: TimetableView; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

interface ViewBarProps {
  view: TimetableView;
  onChange: (view: TimetableView) => void;
  onPreviousWeek: () => void;
  onNextWeek: () => void;
}

/** Switches between day, week and month, and moves by a week. The month has its own arrows. */
export function ViewBar({ view, onChange, onPreviousWeek, onNextWeek }: ViewBarProps) {
  const { isWide } = useLayout();
  return (
    <View style={styles.bar}>
      <View style={isWide ? styles.wideViews : styles.views}>
        <SegmentedControl accessibilityLabel="Timetable view" options={VIEWS} value={view} onChange={onChange} />
      </View>
      <View style={styles.arrows}>
        {view === 'month' ? null : (
          <>
            <IconButton icon="chevron-back" label="Previous Week" onPress={onPreviousWeek} style={styles.arrow} />
            <IconButton icon="chevron-forward" label="Next Week" onPress={onNextWeek} style={styles.arrow} />
          </>
        )}
      </View>
    </View>
  );
}

const ARROW_WIDTH = 38;

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center' },
  views: { flex: 1 },
  wideViews: { width: 320 },
  /** Keeps its width in the month view, so the switch does not move under the finger. */
  arrows: { flexDirection: 'row', width: ARROW_WIDTH * 2, marginRight: -8 },
  arrow: { width: ARROW_WIDTH },
});
