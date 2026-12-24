import React from 'react';
import { Card, Section, TrendChart } from '@/components/ui';
import type { SemesterSummary } from '@/lib/semesterResults';

/** Room under the lowest point, so a small change does not look like a crash. */
const MARGIN = 1;

/** SGPA per semester. Needs two results, because one point is not a trend. */
export function SgpaTrend({ semesters }: { semesters: readonly SemesterSummary[] }) {
  const points = semesters.flatMap(({ number, result }) => (result ? [{ label: `Sem ${number}`, value: result.sgpa }] : []));
  if (points.length < 2) return null;
  const values = points.map(({ value }) => value);

  return (
    <Section title="SGPA by Semester">
      <Card>
        <TrendChart
          points={points}
          min={Math.max(0, Math.floor(Math.min(...values)) - MARGIN)}
          max={Math.ceil(Math.max(...values))}
          height={140}
          format={(value) => value.toFixed(2)}
          summary={`SGPA by semester. ${points.map(({ label, value }) => `${label}, ${value.toFixed(2)}`).join('. ')}.`}
        />
      </Card>
    </Section>
  );
}
