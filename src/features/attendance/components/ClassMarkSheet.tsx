import { format, parseISO } from 'date-fns';
import React from 'react';
import { AttendanceStatusSheet } from '@/components/ui';
import { formatTime } from '@/lib/dateUtils';
import { toDateString } from '@/lib/schedule';
import { useCurrentMinute } from '@/stores';
import type { AttendanceStatus } from '@/types';
import { useClassMarks, type ClassOnDate } from '../hooks/useClassMarks';

/** A class to mark, with what the sheet says about it. */
export interface MarkableClass extends ClassOnDate {
  /** Missing when the class was removed from the timetable. */
  startTime?: string;
}

interface ClassMarkSheetProps {
  visible: boolean;
  onClose: () => void;
  subjectName: string;
  /** Kept while the sheet slides away, so its text does not vanish first. */
  item: MarkableClass | null;
}

/** Classes that are still to come count as attended, so only the others are worth saying ahead. */
const PLANS: readonly AttendanceStatus[] = ['absent', 'cancelled'];

const describeWhen = ({ date, startTime }: MarkableClass) => [format(parseISO(date), 'EEE d MMM'), startTime ? formatTime(startTime) : null].filter(Boolean).join(', ');

/** Marks one class on one date. A class on a later day can only be planned around. */
export function ClassMarkSheet({ visible, onClose, subjectName, item }: ClassMarkSheetProps) {
  const today = toDateString(useCurrentMinute());
  const { getStatus, setStatus } = useClassMarks();
  if (!item) return null;

  const status = getStatus(item);
  const when = describeWhen(item);
  return (
    <AttendanceStatusSheet
      visible={visible}
      onClose={onClose}
      subjectName={subjectName}
      when={when}
      isPlan={item.date > today}
      statuses={item.date > today ? PLANS : undefined}
      current={status}
      onSelect={(next) => setStatus(item, next)}
    />
  );
}
