import React from 'react';
import type { AttendanceStatus } from '@/types';
import { triggerHaptic } from '@/utils/haptics';
import { getMarkLabel } from '@/lib/attendanceWords';
import { Sheet } from './Sheet';
import { StatusChoices } from './StatusChoices';

interface AttendanceStatusSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Which class is being marked. */
  subjectName: string;
  /** Date and time in words, such as "Tue 22 Dec, 11:00 AM". */
  when: string;
  /** For a class that has not started yet. */
  isPlan?: boolean;
  statuses?: readonly AttendanceStatus[];
  /** Undefined when nothing has been marked yet. */
  current?: AttendanceStatus;
  /** Undefined removes the mark. The class then counts as attended once it is over. */
  onSelect: (status: AttendanceStatus | undefined) => void;
}

const ALL: readonly AttendanceStatus[] = ['present', 'absent', 'cancelled', 'holiday'];

/** Marks one class. */
export function AttendanceStatusSheet({ visible, onClose, subjectName, when, isPlan = false, statuses = ALL, current, onSelect }: AttendanceStatusSheetProps) {
  return (
    <Sheet visible={visible} onClose={onClose} title={subjectName} message={when}>
      <StatusChoices
        choices={statuses.map((status) => ({ status, label: getMarkLabel(status, isPlan) }))}
        current={current}
        onSelect={(status) => {
          triggerHaptic('success');
          onSelect(status);
          onClose();
        }}
      />
    </Sheet>
  );
}
