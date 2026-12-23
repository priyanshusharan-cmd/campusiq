import type { SemesterOutlook } from '@/features/academics/hooks/useSemesterOutlook';
import { getScorecardRows } from '@/lib/semesterResults';
import type { Report } from '@/lib/pdfGenerator';
import { useAcademicStore, useSettingsStore } from '@/stores';
import { buildPerformanceReport } from '@/features/academics/performanceReport';

/** Returns a function that puts this semester's marks and grades on paper. */
export function usePerformanceReport({ number, semester, subjects, projection, needs, isFinished }: SemesterOutlook): () => Report {
  const scheme = useAcademicStore((s) => s.gradeScheme);
  const gradeEntries = useAcademicStore((s) => s.gradeEntries);
  const passingMarks = useSettingsStore((s) => s.passingMarks);

  return () => {
    const results = isFinished ? getScorecardRows(semester, gradeEntries, subjects) : null;
    return buildPerformanceReport({ semesterNumber: number, projection, needs, results, scheme, passingMarks });
  };
}
