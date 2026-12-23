import { showToast } from '@/components/ui';
import { exportTimetable, importFromFile, type TransferResult } from '@/features/transfer';
import { Alert } from '@/platform/alert';
import { useProfileStore } from '@/stores';

async function run(transfer: Promise<TransferResult>, failureTitle: string): Promise<void> {
  const result = await transfer;
  if (result.status === 'done') showToast(result.message);
  if (result.status === 'failed') Alert.alert(failureTitle, result.message);
}

/** Sharing and importing the timetable as a file, with the outcome shown to the student. */
export function useTimetableFile() {
  const semester = useProfileStore((s) => s.profile?.currentSemester) || 1;
  return {
    shareTimetable: () => run(exportTimetable(), "Couldn't share your timetable"),
    importTimetable: () => run(importFromFile({ expected: 'timetable', semester }), "Couldn't import that file"),
  };
}
