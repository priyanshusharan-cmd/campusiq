import { describeProjection } from '@/features/academics/gradeWords';
import { formatMarks } from '@/features/academics/assessments';
import { getResultGrade } from '@/features/academics/resultGrade';
import type { ResultRow } from '@/lib/semesterResults';
import type { SubjectNeeds } from '@/features/academics/subjectNeeds';
import type { Report, ReportSection } from '@/lib/pdfGenerator';
import { formatProjectedSgpa, type SgpaProjection } from '@/lib/sgpaProjection';
import type { GradeScheme } from '@/types';

interface PerformanceData {
  semesterNumber: number;
  projection: SgpaProjection;
  needs: readonly SubjectNeeds[];
  /** Results of a finished semester. Null while marks are still coming in. */
  results: readonly ResultRow[] | null;
  scheme: GradeScheme;
  passingMarks: number;
}

const COURSE_COLUMNS = [{ label: 'Code' }, { label: 'Subject' }, { label: 'Credits', align: 'right' }] as const;

function buildResultsSection(results: readonly ResultRow[], scheme: GradeScheme, passingMarks: number): ReportSection {
  return {
    title: 'Results',
    empty: 'Only the total was saved for this semester.',
    columns: [...COURSE_COLUMNS, { label: 'Marks', align: 'right' }, { label: 'Grade', align: 'right' }, { label: 'Points', align: 'right' }],
    rows: results.map((row) => {
      const grade = getResultGrade(row, scheme, passingMarks);
      return [row.code || '–', row.name, row.credits, row.totalMarks || '–', grade?.letter ?? '–', grade ? String(grade.points) : '–'];
    }),
  };
}

function buildSubjectsSection({ needs }: PerformanceData): ReportSection {
  return {
    title: 'Subjects',
    empty: 'No subjects in this semester yet.',
    columns: [...COURSE_COLUMNS, { label: 'Marks so far', align: 'right' }, { label: 'Expected grade', align: 'right' }, { label: 'Points', align: 'right' }],
    rows: needs.map(({ subject, secured, expected }) => [
      subject.code || '–',
      subject.name,
      String(subject.credits),
      `${formatMarks(secured)} of 100`,
      expected?.grade.gradeLetter ?? '–',
      expected ? String(expected.grade.gradePoints) : '–',
    ]),
  };
}

/** This semester on paper: every subject with its marks and grade, and what an estimate assumes. */
export function buildPerformanceReport(data: PerformanceData): Report {
  const { semesterNumber, projection, needs, results, scheme, passingMarks } = data;
  const credits = results ? results.reduce((sum, row) => sum + (Number(row.credits) || 0), 0) : needs.reduce((sum, { subject }) => sum + subject.credits, 0);
  const label = results ? 'SGPA' : 'Expected SGPA';
  return {
    title: 'Performance report',
    subtitle: `Semester ${semesterNumber}. Grade scale: ${scheme.name}.`,
    figures: [
      { value: formatProjectedSgpa(projection), label },
      { value: String(credits), label: 'Credits' },
    ],
    note: results ? undefined : `${label}: ${describeProjection(projection)}.`,
    sections: [results ? buildResultsSection(results, scheme, passingMarks) : buildSubjectsSection(data)],
  };
}
