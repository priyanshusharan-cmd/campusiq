import type { SemesterOutlook } from '@/features/academics/hooks/useSemesterOutlook';
import { getScorecardRows } from '@/lib/semesterResults';
import { shareReport } from '@/lib/pdfGenerator';
import { useAcademicStore, useSettingsStore } from '@/stores';
import { buildPerformanceReport } from '@/features/academics/performanceReport';

/** Returns a function that shares this semester's marks and grades as a PDF. */
export function usePerformanceReport({ number, semester, subjects, projection, needs, isFinished }: SemesterOutlook): () => Promise<void> {
  const scheme = useAcademicStore((s) => s.gradeScheme);
  const gradeEntries = useAcademicStore((s) => s.gradeEntries);
  const passingMarks = useSettingsStore((s) => s.passingMarks);

  return () => {
    const results = isFinished ? getScorecardRows(semester, gradeEntries, subjects) : null;
    return shareReport(buildPerformanceReport({ semesterNumber: number, projection, needs, results, scheme, passingMarks }));
  };
}
