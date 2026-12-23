import { showToast } from '@/components/ui';
import { useAttendanceStore, useTimetableStore } from '@/stores';
import { getActiveSubjects } from '@/stores/useSubjectStore';
import type { DayChange } from './dayMarks';

const DONE: Record<DayChange, string> = {
  attended: 'Every class marked as attended',
  missed: 'Every class marked as missed',
  holiday: 'Marked as a holiday',
  exam: 'Marked as an exam day',
  clear: 'Day cleared',
};

function clearDay(date: string): void {
  const { records, loadRecords } = useAttendanceStore.getState();
  const thisSemester = new Set(getActiveSubjects().map(({ id }) => id));
  loadRecords(records.filter((record) => record.date !== date || !thisSemester.has(record.subjectId)));
}

/** Changes a whole day at once, with Undo. */
export function changeDay(date: string, change: DayChange): void {
  const { getRecordsByDate, markBulkAttendance, markDayAsHoliday, markDayAsExam } = useAttendanceStore.getState();
  const { events, setEvent } = useTimetableStore.getState();
  const recordsBefore = getRecordsByDate(date);
  const eventBefore = events[date] ?? null;

  if (change === 'holiday') markDayAsHoliday(date);
  else if (change === 'exam') markDayAsExam(date);
  else {
    setEvent(date, null);
    if (change === 'clear') clearDay(date);
    else markBulkAttendance(date, change === 'attended' ? 'present' : 'absent');
  }

  showToast(DONE[change], {
    label: 'Undo',
    onPress: () => {
      const { records, loadRecords } = useAttendanceStore.getState();
      loadRecords([...records.filter((record) => record.date !== date), ...recordsBefore]);
      setEvent(date, eventBefore);
    },
  });
}
