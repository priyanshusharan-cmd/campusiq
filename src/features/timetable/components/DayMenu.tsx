import { format, parseISO } from 'date-fns';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, ListRow, Sheet } from '@/components/ui';
import { getMarkLabel } from '@/components/ui/attendanceStatus';
import { StatusChoices } from '@/components/ui/StatusChoices';
import { toDateString } from '@/lib/schedule';
import { useCurrentMinute } from '@/stores';
import { spacing } from '@/theme';
import type { AttendanceStatus } from '@/types';
import { triggerHaptic } from '@/utils/haptics';
import { changeDay } from '../changeDay';
import { describeDay, getDayChoices, getDayStatus, summarizeDay, type DaySources } from '../dayMarks';
import { isInSemester } from '../daySchedule';

interface DayMenuProps {
  date: string | null;
  sources: DaySources;
  visible: boolean;
  onClose: () => void;
  /** Shows the day's classes. Left out where they are already on the screen. */
  onOpenDay?: (date: string) => void;
}

/** Marks a whole day with the same buttons that mark one class. */
export function DayMenu({ date, sources, visible, onClose, onOpenDay }: DayMenuProps) {
  const router = useRouter();
  const now = useCurrentMinute();
  if (!date) return null;

  const today = toDateString(now);
  const summary = summarizeDay(date, sources);
  const current = getDayStatus(summary);
  const choices = getDayChoices(summary, date, now).map((status) => ({ status, label: getMarkLabel(status, date > today) }));
  const change = (next: AttendanceStatus | undefined) => {
    triggerHaptic('success');
    changeDay(date, next);
    onClose();
  };
  const closeAnd = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={format(parseISO(date), 'EEEE d MMMM')} message={describeDay(summary, date < today)}>
      <StatusChoices label="The whole day" choices={choices} current={current} onSelect={change} />
      {summary.records.length > 0 && !current ? <Button label="Clear all marks" variant="secondary" size="sm" onPress={() => change(undefined)} style={styles.clear} /> : null}
      <View style={styles.actions}>
        {onOpenDay && summary.classes > 0 ? <ListRow title="Open this day" icon="calendar-outline" onPress={closeAnd(() => onOpenDay(date))} /> : null}
        {!summary.event && isInSemester(date, sources.semester ?? {}) ? (
          <ListRow title="Add an extra class" icon="add-outline" onPress={closeAnd(() => router.push({ pathname: '/create-extra-class', params: { date } }))} />
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  clear: { alignSelf: 'center' },
  /** Rows bring their own padding, so they line up with the sheet's title. */
  actions: { marginHorizontal: -spacing.lg },
});
