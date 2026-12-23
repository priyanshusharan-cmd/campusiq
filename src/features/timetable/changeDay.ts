import { showToast } from '@/components/ui';
import { useAttendanceStore, useTimetableStore } from '@/stores';
import { getActiveSubjects } from '@/stores/useSubjectStore';
import type { AttendanceStatus } from '@/types';

const DONE: Record<AttendanceStatus, string> = {
  present: 'All marked as attended',
  absent: 'All marked as missed',
  cancelled: 'All marked as cancelled',
  holiday: 'Marked as a holiday',
};

function clearDay(date: string): void {
  const { records, loadRecords } = useAttendanceStore.getState();
  const thisSemester = new Set(getActiveSubjects().map(({ id }) => id));
  loadRecords(records.filter((record) => record.date !== date || !thisSemester.has(record.subjectId)));
}

/** Marks a whole day at once, with Undo. Undefined removes its marks. */
export function changeDay(date: string, status: AttendanceStatus | undefined): void {
  const { getRecordsByDate, markBulkAttendance, markDayAsHoliday } = useAttendanceStore.getState();
  const { events, setEvent } = useTimetableStore.getState();
  const recordsBefore = getRecordsByDate(date);
  const eventBefore = events[date] ?? null;

  if (status === 'holiday') markDayAsHoliday(date);
  else {
    setEvent(date, null);
    if (status) markBulkAttendance(date, status);
    else clearDay(date);
  }

  showToast(status ? DONE[status] : 'Marks removed', {
    label: 'Undo',
    onPress: () => {
      const { records, loadRecords } = useAttendanceStore.getState();
      loadRecords([...records.filter((record) => record.date !== date), ...recordsBefore]);
      setEvent(date, eventBefore);
    },
  });
}
