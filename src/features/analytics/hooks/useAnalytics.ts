import { useMemo } from 'react';
import { useSemesterOutlook, type SemesterOutlook } from '@/features/academics/hooks/useSemesterOutlook';
import { listSemesters, type SemesterSummary } from '@/lib/semesterResults';
import { sortByUrgency } from '@/features/attendance/overview';
import type { OverallAttendance } from '@/lib/subjectAttendance';
import { useAcademicStore, useOverallAttendance, useSubjectAttendance } from '@/stores';
import type { SubjectAttendance } from '@/types';

export interface Analytics {
  cgpa: number;
  /** All classes together, the same number as on Home and Attendance. */
  overall: OverallAttendance;
  /** The subject that needs attention most comes first. */
  attendance: SubjectAttendance[];
  semesters: SemesterSummary[];
  outlook: SemesterOutlook;
}

/** Everything the charts show, read from what the app saves. */
export function useAnalytics(): Analytics {
  const outlook = useSemesterOutlook();
  const overall = useOverallAttendance();
  const attendance = useSubjectAttendance();
  const cgpa = useAcademicStore((s) => s.getCGPA());
  const saved = useAcademicStore((s) => s.semesters);
  const gradeEntries = useAcademicStore((s) => s.gradeEntries);
  const semesters = useMemo(() => listSemesters(saved, gradeEntries, outlook.number), [gradeEntries, outlook.number, saved]);

  return { cgpa, overall, attendance: sortByUrgency(attendance), semesters, outlook };
}
