import { useMemo } from 'react';
import { useSettingsStore } from '@/stores';
import type { TimeSlot } from '@/types';

/** When the college day starts and ends, from settings. */
export function useCollegeHours(): TimeSlot {
  const startTime = useSettingsStore((s) => s.collegeStartTime);
  const endTime = useSettingsStore((s) => s.collegeEndTime);
  return useMemo(() => ({ startTime, endTime }), [startTime, endTime]);
}
