import { showToast, statusLooks } from '@/components/ui';
import { findClassRecord } from '@/lib/subjectAttendance';
import { useAttendanceStore, useTimetableStore } from '@/stores';
import type { AttendanceStatus } from '@/types';

/** One class on one date. */
export interface ClassOnDate {
  subjectId: string;
  date: string;
  /** Missing only for old marks that were saved without a class. */
  entryId?: string;
  recordId?: string;
}

/** Reads and changes the mark of single classes. */
export function useClassMarks() {
  const records = useAttendanceStore((s) => s.records);
  const entries = useTimetableStore((s) => s.entries);
  const markAttendance = useAttendanceStore((s) => s.markAttendance);
  const clearClassMark = useAttendanceStore((s) => s.clearClassMark);
  const removeRecord = useAttendanceStore((s) => s.removeRecord);

  const getStatus = ({ subjectId, date, entryId }: ClassOnDate): AttendanceStatus | undefined =>
    findClassRecord(subjectId, { dateStr: date, entryId }, { entries, records })?.status;

  /** Undefined removes the mark. */
  const setStatus = ({ subjectId, date, entryId, recordId }: ClassOnDate, status: AttendanceStatus | undefined) => {
    if (status) markAttendance(subjectId, date, status, entryId);
    else if (entryId) clearClassMark(subjectId, date, entryId);
    else if (recordId) removeRecord(recordId);
  };

  const setStatusWithUndo = (item: ClassOnDate, status: AttendanceStatus | undefined) => {
    const previous = getStatus(item);
    if (status === previous) return;
    setStatus(item, status);
    showToast(status ? `Marked as ${statusLooks[status].label.toLowerCase()}` : 'Mark removed', { label: 'Undo', onPress: () => setStatus(item, previous) });
  };

  return { getStatus, setStatus, setStatusWithUndo };
}
