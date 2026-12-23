import { useCallback } from 'react';
import { useActiveSubjects, useAttendanceStore, useCurrentMinute, useProfileStore, useSubjectAttendance, useTimetableStore, withSubjects } from '@/stores';
import type { TimeSlot } from '@/types';
import { getDaySchedule, type DaySchedule } from '../daySchedule';

/** Looks up everything the timetable shows for a date. */
export function useSchedule(collegeHours: TimeSlot): (date: string) => DaySchedule {
  const entries = useTimetableStore((s) => s.entries);
  const events = useTimetableStore((s) => s.events);
  const records = useAttendanceStore((s) => s.records);
  const semester = useProfileStore((s) => s.profile);
  const subjects = useActiveSubjects();
  const attendance = useSubjectAttendance();
  const now = useCurrentMinute();

  return useCallback(
    (date) => getDaySchedule(date, { entries, events, records, semester, attendance, collegeHours, now, addSubjects: (list) => withSubjects(list, subjects) }),
    [entries, events, records, semester, attendance, collegeHours, now, subjects],
  );
}
