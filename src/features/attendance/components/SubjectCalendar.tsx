import React from 'react';
import { View } from 'react-native';
import { MonthCalendar, Text, type DayMark } from '@/components/ui';
import { useSettingsStore } from '@/stores';
import type { Subject } from '@/types';
import { useSheetItem } from '../hooks/useSheetItem';
import { DaySheet } from './DaySheet';

interface SubjectCalendarProps {
  subject: Subject;
  dayMarks: ReadonlyMap<string, DayMark>;
}

/** Explained only when the calendar has one, to keep the usual legend to two words. */
const RARE_MARKS: readonly DayMark[] = ['assumed', 'cancelled', 'holiday', 'exam', 'mixed'];

/** The subject's classes by day. Pressing a day marks it. */
export function SubjectCalendar({ subject, dayMarks }: SubjectCalendarProps) {
  const weekStartsOn = useSettingsStore((s) => s.weekStartsOn);
  const day = useSheetItem<string>();
  const used = new Set(dayMarks.values());

  return (
    <View>
      <MonthCalendar
        getStatus={(date) => dayMarks.get(date)}
        onPressDay={day.open}
        weekStartsOn={weekStartsOn}
        legend={['present', 'absent', ...RARE_MARKS.filter((mark) => used.has(mark))]}
      />
      <Text variant="small" tone="secondary">
        Press a day to mark it.
      </Text>
      <DaySheet subject={subject} date={day.item} visible={day.isOpen} onClose={day.close} />
    </View>
  );
}
