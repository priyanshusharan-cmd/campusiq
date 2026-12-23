import { format, parseISO } from 'date-fns';
import React from 'react';
import { ActionMenu, AttendanceStatusSheet, type MenuAction } from '@/components/ui';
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

const describeWhen = ({ date, startTime }: MarkableClass) => [format(parseISO(date), 'EEE d MMM'), startTime ? formatTime(startTime) : null].filter(Boolean).join(', ');

/** Marks one class on one date. A class on a later day can only be planned around. */
export function ClassMarkSheet({ visible, onClose, subjectName, item }: ClassMarkSheetProps) {
  const today = toDateString(useCurrentMinute());
  const { getStatus, setStatusWithUndo } = useClassMarks();
  if (!item) return null;

  const status = getStatus(item);
  const when = describeWhen(item);
  const change = (next: AttendanceStatus | undefined) => setStatusWithUndo(item, next);
  if (item.date <= today) {
    return <AttendanceStatusSheet visible={visible} onClose={onClose} subjectName={subjectName} when={when} current={status} onSelect={change} onClear={() => change(undefined)} />;
  }

  const actions: MenuAction[] = [
    { label: "I'll miss it", icon: 'close', onPress: () => change('absent') },
    { label: "It's cancelled", icon: 'remove', onPress: () => change('cancelled') },
  ];
  if (status) actions.push({ label: 'Remove mark', icon: 'refresh-outline', onPress: () => change(undefined) });
  return <ActionMenu visible={visible} onClose={onClose} title={subjectName} message={`${when}. This class is still to come.`} actions={actions} />;
}
