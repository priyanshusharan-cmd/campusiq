import { useRouter } from 'expo-router';
import React from 'react';
import { Section, StatRow } from '@/components/ui';
import { SgpaTrend } from '@/features/academics/components/SgpaTrend';
import { TwoColumns } from '@/features/academics/components/TwoColumns';
import { formatPercent } from '@/lib/percent';
import { useLayout } from '@/hooks/useLayout';
import { formatProjectedSgpa } from '@/lib/sgpaProjection';
import type { Analytics } from '../hooks/useAnalytics';
import { AttendanceBars, describeTargetLine } from './AttendanceBars';
import { TabNote } from './TabNote';

/** CGPA, attendance and expected SGPA, and how the first two developed. */
export function OverviewTab({ analytics }: { analytics: Analytics }) {
  const router = useRouter();
  const { isWide } = useLayout();
  const { cgpa, overall, attendance, semesters, outlook } = analytics;
  const { projection, isFinished } = outlook;
  const results = semesters.filter(({ result }) => result !== null);

  const stats = (
    <StatRow
      stats={[
        { label: 'CGPA', value: cgpa > 0 ? cgpa.toFixed(2) : '–', onPress: () => router.push('/gpa?tab=tracker') },
        { label: 'Attendance', value: overall.total > 0 ? formatPercent(overall.percentage, overall.target) : '–', onPress: () => router.push('/attendance') },
        { label: isFinished ? 'SGPA' : 'Expected SGPA', value: formatProjectedSgpa(projection), onPress: () => router.push('/gpa?tab=goals') },
      ]}
    />
  );
  const trend = results.length < 2 ? <TabNote title="SGPA by semester" text="Add the results of two semesters to see how your SGPA changes." /> : <SgpaTrend semesters={semesters} />;
  const bars = (
    <Section title="Attendance by subject" footnote={describeTargetLine(attendance)}>
      <AttendanceBars attendance={attendance} />
    </Section>
  );

  if (isWide) return <TwoColumns main={<>{stats}{bars}</>} side={trend} />;
  return (
    <>
      {stats}
      {trend}
      {bars}
    </>
  );
}
