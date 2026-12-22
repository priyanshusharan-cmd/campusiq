// Campora — useTimetableData Hook
// Encapsulates timetable data logic

import { useState, useMemo } from 'react';
import { startOfWeek, addDays, format, parseISO } from 'date-fns';
import { useClassesForDate, useCurrentMinute, useSubjectStore } from '@/stores';
import { getDayOfWeek, toDateString } from '@/lib';
import type { DayOfWeek } from '@/types';

/** Monday to Sunday of the week that contains `today`. */
function getWeekDays(today: string) {
  const monday = startOfWeek(parseISO(today), { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    const dateString = toDateString(date);
    return {
      index: i as DayOfWeek,
      label: format(date, 'EEE'),
      dateText: format(date, 'd MMM'),
      dateString,
      isToday: dateString === today,
    };
  });
}

export function useTimetableData() {
  const today = toDateString(useCurrentMinute());
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() => getDayOfWeek(today));
  const subjects = useSubjectStore((s) => s.subjects);
  const days = useMemo(() => getWeekDays(today), [today]);
  const classes = useClassesForDate(days[selectedDay].dateString);

  return {
    selectedDay,
    setSelectedDay,
    classes,
    subjects,
    days,
  };
}
