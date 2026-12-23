import { useRouter } from 'expo-router';
import React from 'react';
import { RowGroup } from '@/components/ui';
import { formatPercent } from '@/lib/percent';
import { describeOutlook, getWeather } from '@/lib/forecast';
import type { SubjectAttendance } from '@/types';
import { SubjectBar } from './SubjectBar';

/** "30 of 35, 5 missed, can miss 5 more" */
function describeAttendance(attendance: SubjectAttendance): string {
  const outlook = describeOutlook(attendance);
  if (attendance.totalClasses === 0) return outlook;
  return `${attendance.present} of ${attendance.totalClasses}, ${attendance.absent} missed, ${outlook.charAt(0).toLowerCase()}${outlook.slice(1)}`;
}

interface AttendanceBarsProps {
  attendance: readonly SubjectAttendance[];
  /** Adds the numbers behind each bar. */
  isDetailed?: boolean;
}

/** Attendance of every subject against its own target. */
export function AttendanceBars({ attendance, isDetailed = false }: AttendanceBarsProps) {
  const router = useRouter();
  return (
    <RowGroup>
      {attendance.map((item) => {
        const { subjectId, subjectName, percentage, target, totalClasses } = item;
        const hasClasses = totalClasses > 0;
        return (
          <SubjectBar
            key={subjectId}
            name={subjectName}
            value={hasClasses ? formatPercent(percentage, target) : '–'}
            note={isDetailed ? describeAttendance(item) : undefined}
            isProblem={getWeather(item) === 'rain'}
            percentage={hasClasses ? percentage : 0}
            target={target}
            onPress={() => router.push({ pathname: '/attendance/[id]', params: { id: subjectId, tab: 'attendance' } })}
          />
        );
      })}
    </RowGroup>
  );
}

/** Explains the tick, and names the target when every subject has the same one. */
export function describeTargetLine(attendance: readonly SubjectAttendance[]): string {
  const targets = new Set(attendance.map(({ target }) => target));
  return targets.size === 1 ? `The line is your target, ${[...targets][0]}%.` : "The line is each subject's target.";
}
