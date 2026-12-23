import { useMemo } from 'react';
import { useGradingSettings } from '@/features/grading/hooks/useGradingSettings';
import { projectSgpa, type SgpaProjection } from '@/lib/sgpaProjection';
import { useAcademicStore, useActiveSubjects } from '@/stores';
import type { Semester, Subject } from '@/types';
import { getFinalSgpa } from '@/lib/semesterResults';
import { getSubjectNeeds, sortByExpected, type SubjectNeeds } from '../subjectNeeds';
import { useCurrentSemester } from './useCurrentSemester';

export interface SemesterOutlook {
  number: number;
  semester?: Semester;
  subjects: Subject[];
  projection: SgpaProjection;
  /** Highest expected marks first. */
  needs: SubjectNeeds[];
  /** Every course has its result. */
  isFinished: boolean;
}

/** Where this semester is heading and what each subject still needs. */
export function useSemesterOutlook(): SemesterOutlook {
  const { number, semester } = useCurrentSemester();
  const subjects = useActiveSubjects();
  const scheme = useAcademicStore((s) => s.gradeScheme);
  const settings = useGradingSettings();

  const finalSgpa = useMemo(() => getFinalSgpa(semester, subjects), [semester, subjects]);
  const projection = useMemo(() => projectSgpa({ subjects, scheme, settings, finalSgpa }), [finalSgpa, scheme, settings, subjects]);
  const needs = useMemo(() => sortByExpected(subjects.map((subject) => getSubjectNeeds(subject, scheme, settings))), [scheme, settings, subjects]);

  return { number, semester, subjects, projection, needs, isFinished: finalSgpa !== undefined };
}
