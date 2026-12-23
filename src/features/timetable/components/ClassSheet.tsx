import { format, parseISO } from 'date-fns';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, ListRow, Sheet, showToast, statusLooks } from '@/components/ui';
import { formatTimeRange } from '@/features/classes/classTime';
import { deleteClass } from '@/features/classes/deleteClass';
import { useAttendanceStore } from '@/stores';
import { spacing } from '@/theme';
import type { AttendanceStatus } from '@/types';
import { triggerHaptic } from '@/utils/haptics';
import { describeClassState, type ScheduledClass } from '../daySchedule';
import { StatusChoices, type StatusChoice } from './StatusChoices';

interface ClassSheetProps {
  item: ScheduledClass | null;
  today: string;
  visible: boolean;
  onClose: () => void;
}

const HAPPENED: readonly StatusChoice[] = [
  { status: 'present', label: 'Attended' },
  { status: 'absent', label: 'Missed' },
  { status: 'cancelled', label: 'Cancelled' },
  { status: 'holiday', label: 'Holiday' },
];

/** A class on a later day has not happened, so it can only be planned around. */
const PLANNED: readonly StatusChoice[] = [
  { status: 'absent', label: "I'll miss it" },
  { status: 'cancelled', label: "It's cancelled" },
];

/** Everything a student can do with one class. Marking it is the first thing in reach. */
export function ClassSheet({ item, today, visible, onClose }: ClassSheetProps) {
  const router = useRouter();
  const markAttendance = useAttendanceStore((s) => s.markAttendance);
  const clearClassMark = useAttendanceStore((s) => s.clearClassMark);
  if (!item) return null;

  const { entry, date, status } = item;
  const { id, subjectId, subjectName, type, room, faculty } = entry;
  const weekday = format(parseISO(date), 'EEEE');
  const details = [format(parseISO(date), 'EEE d MMM'), formatTimeRange(entry), type === 'lab' ? 'lab' : null, room, faculty].filter(Boolean).join(', ');
  const state = describeClassState(item, date === today);

  const setStatus = (next: AttendanceStatus | undefined) => (next ? markAttendance(subjectId, date, next, id) : clearClassMark(subjectId, date, id));
  const change = (next: AttendanceStatus | undefined) => {
    triggerHaptic('success');
    setStatus(next);
    showToast(next ? `Marked as ${statusLooks[next].label.toLowerCase()}` : 'Mark removed', { label: 'Undo', onPress: () => setStatus(status) });
    onClose();
  };
  const closeAnd = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={subjectName} message={state ? `${details}. ${state}.` : details}>
      <StatusChoices choices={date > today ? PLANNED : HAPPENED} current={status} onSelect={change} />
      {status ? <Button label="Remove the mark" variant="quiet" size="sm" onPress={() => change(undefined)} style={styles.remove} /> : null}
      <View style={styles.actions}>
        <ListRow title="Open subject" icon="book-outline" onPress={closeAnd(() => router.push({ pathname: '/attendance/[id]', params: { id: subjectId, tab: 'overview' } }))} />
        <ListRow title="Edit class" icon="create-outline" onPress={closeAnd(() => router.push({ pathname: '/create-class', params: { editId: id } }))} />
        <ListRow title="Delete class" subtitle={entry.date ? undefined : `Removes it from every ${weekday}`} icon="trash-outline" destructive onPress={closeAnd(() => deleteClass(id))} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  remove: { alignSelf: 'center' },
  /** Rows bring their own padding, so they line up with the sheet's title. */
  actions: { marginHorizontal: -spacing.lg },
});
