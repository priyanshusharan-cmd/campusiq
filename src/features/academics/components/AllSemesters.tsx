import React, { useMemo } from 'react';
import { countOf } from '@/lib/subjectData';
import { useLayout } from '@/hooks/useLayout';
import { cgpaToPercentage } from '@/lib/gradeUtils';
import { useAcademicStore } from '@/stores';
import type { SemesterOutlook } from '../hooks/useSemesterOutlook';
import { listSemesters } from '@/lib/semesterResults';
import { CgpaPlanner } from './CgpaPlanner';
import { FigureSummary } from '@/components/ui/FigureSummary';
import { SemesterList } from './SemesterList';
import { SgpaTrend } from './SgpaTrend';
import { TwoColumns } from '@/components/ui/TwoColumns';

function describeCgpa(cgpa: number, results: number): string {
  return results === 0 ? 'Open a semester below to add its result' : `roughly ${cgpaToPercentage(cgpa).toFixed(1)}%, colleges differ`;
}

interface AllSemestersProps {
  outlook: SemesterOutlook;
  /** Makes an SGPA the target of this semester's plan. */
  onPlan: (sgpa: number) => void;
}

/** The CGPA, how each semester added to it, and what a higher one takes. */
export function AllSemesters({ outlook, onPlan }: AllSemestersProps) {
  const { isWide } = useLayout();
  const saved = useAcademicStore((s) => s.semesters);
  const gradeEntries = useAcademicStore((s) => s.gradeEntries);
  const cgpa = useAcademicStore((s) => s.getCGPA());
  const semesters = useMemo(() => listSemesters(saved, gradeEntries, outlook.number), [gradeEntries, outlook.number, saved]);
  const results = semesters.filter(({ result }) => result !== null).length;

  const figure = <FigureSummary value={results > 0 ? cgpa.toFixed(2) : null} title={results > 0 ? `CGPA after ${countOf(results, 'semester')}` : 'No CGPA yet'} detail={describeCgpa(cgpa, results)} />;
  const planner = <CgpaPlanner semesters={semesters} outlook={outlook} onPlan={onPlan} />;

  if (isWide) {
    return (
      <TwoColumns
        main={
          <>
            {figure}
            <SemesterList semesters={semesters} />
          </>
        }
        side={
          <>
            <SgpaTrend semesters={semesters} />
            {planner}
          </>
        }
      />
    );
  }
  return (
    <>
      {figure}
      <SgpaTrend semesters={semesters} />
      <SemesterList semesters={semesters} />
      {planner}
    </>
  );
}
