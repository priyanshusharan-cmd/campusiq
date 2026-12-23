import { useMemo } from 'react';
import type { AttendanceSources } from '@/lib/subjectAttendance';
import { useAttendanceStore, useCurrentMinute, useProfileStore, useTimetableStore } from '@/stores';

/** The saved data every attendance calculation needs, as of this minute. */
export function useAttendanceSources(): AttendanceSources & { now: Date } {
  const records = useAttendanceStore((s) => s.records);
  const entries = useTimetableStore((s) => s.entries);
  const events = useTimetableStore((s) => s.events);
  const semester = useProfileStore((s) => s.profile);
  const now = useCurrentMinute();
  return useMemo(() => ({ records, entries, events, semester, now }), [records, entries, events, semester, now]);
}
