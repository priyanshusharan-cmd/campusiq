import React, { useMemo } from 'react';
import { Card, Section, Text, TrendChart } from '@/components/ui';
import { useActiveSubjects } from '@/stores';
import { useAttendanceSources } from '../hooks/useAttendanceSources';
import { getMonthlyTrend } from '../monthlyTrend';
import { formatPercent } from '@/lib/percent';

/** The axis starts a little below the lowest number, so small changes stay visible. */
const getAxisMin = (values: readonly number[]) => Math.max(0, Math.floor((Math.min(...values) - 5) / 10) * 10);

/** Overall attendance month by month, against the target. */
export function TrendSection({ target }: { target: number }) {
  const subjects = useActiveSubjects();
  const sources = useAttendanceSources();
  const points = useMemo(() => getMonthlyTrend(subjects, target, sources), [subjects, target, sources]);

  return (
    <Section title="Month by Month" footnote={points.length < 2 ? undefined : `The dashed line is your ${target}% target.`}>
      <Card>
        {points.length < 2 ? (
          <Text tone="secondary">The trend starts once you have classes in two different months.</Text>
        ) : (
          <TrendChart
            points={points}
            min={getAxisMin([target, ...points.map((point) => point.value)])}
            max={100}
            // Named under the chart, because a label on the line runs into nearby values.
            target={{ value: target, label: '' }}
            format={(value) => formatPercent(value, target)}
            summary={`Attendance by month: ${points.map(({ label, value }) => `${label} ${formatPercent(value, target)}`).join(', ')}. Target ${target}%.`}
          />
        )}
      </Card>
    </Section>
  );
}
