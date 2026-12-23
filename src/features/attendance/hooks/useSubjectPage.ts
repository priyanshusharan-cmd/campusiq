import { useMemo } from 'react';
import { summarizeSubjectAttendance } from '@/lib/subjectAttendance';
import { useSettingsStore, useSubjectStore } from '@/stores';
import type { Subject } from '@/types';
import { getDayMarks, listPastClasses, splitTheoryAndLab } from '../classHistory';
import { forecastRecovery } from '../recovery';
import { useAttendanceSources } from './useAttendanceSources';

export const useSubject = (id: string): Subject | undefined => useSubjectStore((s) => s.subjects.find((subject) => subject.id === id));

/** Everything a subject's page works out from saved data. */
export function useSubjectPage(subject: Subject) {
  const sources = useAttendanceSources();
  const defaultTarget = useSettingsStore((s) => s.attendanceTarget);

  return useMemo(() => {
    const attendance = summarizeSubjectAttendance(subject, defaultTarget, sources);
    const pastClasses = listPastClasses(subject.id, sources);
    return {
      attendance,
      pastClasses,
      dayMarks: getDayMarks(pastClasses, sources.events),
      recovery: forecastRecovery(attendance, sources),
      byType: splitTheoryAndLab(subject, defaultTarget, sources),
    };
  }, [subject, defaultTarget, sources]);
}

export type SubjectPageData = ReturnType<typeof useSubjectPage>;
