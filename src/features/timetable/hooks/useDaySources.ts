import { useMemo } from 'react';
import { useActiveSubjects, useAttendanceStore, useProfileStore, useTimetableStore } from '@/stores';
import type { DaySources } from '../dayMarks';

/** This semester's saved classes, marks and events, for the month view and the day menu. */
export function useDaySources(): DaySources {
  const entries = useTimetableStore((s) => s.entries);
  const events = useTimetableStore((s) => s.events);
  const records = useAttendanceStore((s) => s.records);
  const semester = useProfileStore((s) => s.profile);
  const subjects = useActiveSubjects();

  return useMemo(() => ({ subjectIds: new Set(subjects.map(({ id }) => id)), entries, events, records, semester }), [subjects, entries, events, records, semester]);
}
