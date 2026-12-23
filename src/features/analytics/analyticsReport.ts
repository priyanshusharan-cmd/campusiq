import type { SemesterSummary } from '@/lib/semesterResults';
import type { Report } from '@/lib/pdfGenerator';
import type { OverallAttendance } from '@/lib/subjectAttendance';
import type { SubjectAttendance } from '@/types';

interface AnalyticsData {
  cgpa: number;
  overall: OverallAttendance;
  attendance: readonly SubjectAttendance[];
  semesters: readonly SemesterSummary[];
}

const percent = (value: number) => `${value.toFixed(1)}%`;

/** CGPA, attendance and SGPA history on paper. */
export function buildAnalyticsReport({ cgpa, overall, attendance, semesters }: AnalyticsData): Report {
  return {
    title: 'Analytics report',
    subtitle: 'Attendance this semester and results so far.',
    figures: [
      { value: cgpa > 0 ? cgpa.toFixed(2) : '–', label: 'CGPA' },
      { value: overall.total > 0 ? percent(overall.percentage) : '–', label: 'Attendance' },
    ],
    note: overall.assumed > 0 ? `Attendance counts ${overall.assumed} unmarked ${overall.assumed === 1 ? 'class' : 'classes'} as attended.` : undefined,
    sections: [
      {
        title: 'Attendance by subject',
        empty: 'No subjects in this semester yet.',
        columns: [{ label: 'Subject' }, { label: 'Target', align: 'right' }, { label: 'Attended', align: 'right' }, { label: 'Missed', align: 'right' }, { label: 'Attendance', align: 'right' }],
        rows: attendance.map(({ subjectName, target, present, totalClasses, absent, percentage }) => [
          subjectName,
          `${target}%`,
          `${present} of ${totalClasses}`,
          String(absent),
          totalClasses > 0 ? percent(percentage) : '–',
        ]),
      },
      {
        title: 'SGPA by semester',
        empty: 'No semester results yet.',
        columns: [{ label: 'Semester' }, { label: 'Credits', align: 'right' }, { label: 'SGPA', align: 'right' }],
        rows: semesters.flatMap(({ number, result }) => (result ? [[`Semester ${number}`, String(result.credits), result.sgpa.toFixed(2)]] : [])),
      },
    ],
  };
}

/** One PDF for everything: this semester's marks and grades first, then attendance and earlier results. */
export function combineReports(performance: Report, analytics: Report): Report {
  return {
    ...analytics,
    subtitle: performance.subtitle,
    figures: [...performance.figures, ...analytics.figures],
    note: [performance.note, analytics.note].filter(Boolean).join(' ') || undefined,
    sections: [...performance.sections, ...analytics.sections],
  };
}
