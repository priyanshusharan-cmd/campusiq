import { format, parseISO } from 'date-fns';
import { useRouter } from 'expo-router';
import React from 'react';
import { EmptyState } from '@/components/ui';
import { useProfileStore } from '@/stores';
import type { DaySchedule } from '../daySchedule';

interface DayWithoutClassesProps {
  day: DaySchedule;
  onAddClass: () => void;
  onChangeDay: () => void;
}

const formatDay = (date: string) => format(parseISO(date), 'd MMMM');

/** Says why a day is empty and what can be done about it. */
export function DayWithoutClasses({ day, onAddClass, onChangeDay }: DayWithoutClassesProps) {
  const router = useRouter();
  const semesterStart = useProfileStore((s) => s.profile?.semesterStartDate);
  const semesterEnd = useProfileStore((s) => s.profile?.semesterEndDate);

  if (day.event) {
    const isHoliday = day.event === 'holiday';
    return (
      <EmptyState
        icon={isHoliday ? 'sunny-outline' : 'ribbon-outline'}
        title={isHoliday ? 'Holiday' : 'Exam day'}
        message="Regular classes are off and don't count towards your attendance."
        action={{ label: 'Change this day', onPress: onChangeDay }}
      />
    );
  }
  if (!day.isInSemester) {
    const isBefore = semesterStart !== undefined && day.date < semesterStart;
    return (
      <EmptyState
        icon="calendar-outline"
        title={isBefore ? 'Before your semester' : 'After your semester'}
        message={isBefore ? `It starts on ${formatDay(semesterStart)}.` : `It ends on ${semesterEnd ? formatDay(semesterEnd) : 'an earlier day'}.`}
        action={{ label: 'Change semester dates', onPress: () => router.push({ pathname: '/profile', params: { edit: '1' } }) }}
      />
    );
  }
  return (
    <EmptyState
      icon="calendar-outline"
      title={`No classes on ${format(parseISO(day.date), 'EEEE')}`}
      message="Add one that repeats every week, or an extra class for just this day."
      action={{ label: 'Add class', onPress: onAddClass }}
    />
  );
}
