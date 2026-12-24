import { format, parseISO } from 'date-fns';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ListRow, Sheet } from '@/components/ui';
import { getMarkLabel } from '@/components/ui/attendanceStatus';
import { formatTimeRange } from '@/lib/classTime';
import { deleteClass } from '@/features/classes/deleteClass';
import { useAttendanceStore } from '@/stores';
import { spacing } from '@/theme';
import type { AttendanceStatus } from '@/types';
import { triggerHaptic } from '@/utils/haptics';
import { describeClassState, type ScheduledClass } from '../daySchedule';
import { StatusChoices } from '@/components/ui/StatusChoices';

interface ClassSheetProps {
  item: ScheduledClass | null;
  today: string;
  visible: boolean;
  onClose: () => void;
}

const ALL: readonly AttendanceStatus[] = ['present', 'absent', 'cancelled', 'holiday'];
/** A class on a later day can only be planned around. */
const LATER_DAY: readonly AttendanceStatus[] = ['absent', 'cancelled'];

/** Everything a student can do with one class. Marking it is the first thing in reach. */
export function ClassSheet({ item, today, visible, onClose }: ClassSheetProps) {
  const router = useRouter();
  const markAttendance = useAttendanceStore((s) => s.markAttendance);
  const clearClassMark = useAttendanceStore((s) => s.clearClassMark);
  if (!item) return null;

  const { entry, date, status } = item;
  const { id, subjectId, subjectName, type, room, faculty } = entry;
  const choices = (date > today ? LATER_DAY : ALL).map((choice) => ({ status: choice, label: getMarkLabel(choice, item.moment === 'later') }));
  const weekday = format(parseISO(date), 'EEEE');
  const details = [format(parseISO(date), 'EEE d MMM'), formatTimeRange(entry), type === 'lab' ? 'lab' : null, room, faculty].filter(Boolean).join(', ');
  const state = describeClassState(item, date === today);

  const setStatus = (next: AttendanceStatus | undefined) => (next ? markAttendance(subjectId, date, next, id) : clearClassMark(subjectId, date, id));
  const change = (next: AttendanceStatus | undefined) => {
    triggerHaptic('success');
    setStatus(next);
    onClose();
  };
  const closeAnd = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={subjectName} message={state ? `${details}. ${state}.` : details}>
      <StatusChoices choices={choices} current={status} onSelect={change} />
      <View style={styles.actions}>
        <ListRow title="Open subject" icon="book-outline" onPress={closeAnd(() => router.push({ pathname: '/attendance/[id]', params: { id: subjectId, tab: 'overview' } }))} />
        <ListRow title="Edit class" icon="create-outline" onPress={closeAnd(() => router.push({ pathname: '/create-class', params: { editId: id } }))} />
        <ListRow title="Delete class" subtitle={entry.date ? undefined : `Removes it from every ${weekday}`} icon="trash-outline" destructive onPress={closeAnd(() => deleteClass(id))} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  /** Rows bring their own padding, so they line up with the sheet's title. */
  actions: { marginHorizontal: -spacing.lg },
});
