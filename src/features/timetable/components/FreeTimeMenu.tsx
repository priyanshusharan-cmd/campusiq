import { format, parseISO } from 'date-fns';
import { useRouter } from 'expo-router';
import React from 'react';
import { ActionMenu } from '@/components/ui';
import { formatTimeRange, toTimeText, type MinuteRange } from '@/features/classes/classTime';
import { formatTime } from '@/lib/dateUtils';

export interface FreeTime extends MinuteRange {
  date: string;
}

interface FreeTimeMenuProps {
  slot: FreeTime | null;
  visible: boolean;
  onClose: () => void;
}

const LONGEST_SUGGESTION = 60;

/** Adds a class at the time that was tapped: every week, or an extra class on that day. */
export function FreeTimeMenu({ slot, visible, onClose }: FreeTimeMenuProps) {
  const router = useRouter();
  if (!slot) return null;

  const day = parseISO(slot.date);
  const startTime = toTimeText(slot.start);
  const endTime = toTimeText(Math.min(slot.end, slot.start + LONGEST_SUGGESTION));
  const times = { initialStartTime: startTime, initialEndTime: endTime, date: slot.date };

  return (
    <ActionMenu
      visible={visible}
      onClose={onClose}
      title={`Free at ${formatTime(startTime)}`}
      message={`Add a class on ${format(day, 'EEEE d MMMM')}?`}
      actions={[
        {
          label: 'Weekly class',
          description: `Every ${format(day, 'EEEE')}, ${formatTimeRange({ startTime, endTime })}`,
          icon: 'repeat-outline',
          onPress: () => router.push({ pathname: '/create-class', params: { ...times, initialDay: format(day, 'EEEE') } }),
        },
        {
          label: 'Extra class',
          description: `Only on ${format(day, 'EEEE d MMMM')}`,
          icon: 'add-circle-outline',
          onPress: () => router.push({ pathname: '/create-extra-class', params: times }),
        },
      ]}
    />
  );
}
