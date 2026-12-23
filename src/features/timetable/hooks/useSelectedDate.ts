import { getCollegeDate } from '@/features/classes/classTime';
import { toDateString } from '@/lib/schedule';
import { useCurrentMinute } from '@/stores';
import type { TimeSlot } from '@/types';
import { useTimetableDate } from '../timetableDate';

/** The day being looked at. It stays put when the student comes back, and returns to today on a new day. */
export function useSelectedDate(collegeHours: TimeSlot) {
  const now = useCurrentMinute();
  const calendarDate = toDateString(now);
  const today = getCollegeDate(now, collegeHours);
  const date = useTimetableDate((s) => (s.chosenOn === calendarDate ? s.date : today));
  const selectDate = useTimetableDate((s) => s.selectDate);
  return { today, date, selectDate };
}
