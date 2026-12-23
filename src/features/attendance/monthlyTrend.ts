import { eachMonthOfInterval, endOfMonth, format, parseISO } from 'date-fns';
import type { TrendPoint } from '@/components/ui';
import { toDateString } from '@/lib/schedule';
import { summarizeOverallAttendance, summarizeSubjectAttendance, type AttendanceSources } from '@/lib/subjectAttendance';
import type { Subject } from '@/types';

/** The first day attendance can exist. Without a semester start, that is the first mark. */
function getStart({ records, semester }: AttendanceSources, now: Date): Date {
  if (semester?.semesterStartDate) return parseISO(semester.semesterStartDate);
  const firstMark = records.map((record) => record.date).sort()[0];
  return firstMark ? parseISO(firstMark) : now;
}

/** Overall attendance at the end of each month, and now. Months before the first class are left out. */
export function getMonthlyTrend(subjects: readonly Subject[], target: number, sources: AttendanceSources): TrendPoint[] {
  const { records, semester, now = new Date() } = sources;
  const start = getStart(sources, now);
  const semesterEnd = semester?.semesterEndDate ? parseISO(semester.semesterEndDate) : now;
  const end = semesterEnd < now ? semesterEnd : now;
  if (start > end) return [];

  const months = eachMonthOfInterval({ start, end });
  return months.flatMap((month, index) => {
    const isLatest = index === months.length - 1;
    const until = isLatest ? now : endOfMonth(month);
    const untilDate = toDateString(until);
    const monthSources = { ...sources, now: until, records: isLatest ? records : records.filter((record) => record.date <= untilDate) };
    const { total, percentage } = summarizeOverallAttendance(subjects.map((subject) => summarizeSubjectAttendance(subject, target, monthSources)), target);
    return total > 0 ? [{ label: format(month, 'MMM'), value: percentage }] : [];
  });
}
