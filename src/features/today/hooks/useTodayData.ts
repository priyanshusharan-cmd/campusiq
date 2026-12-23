import { useMemo } from 'react';
import { useProfileStore, useActiveSubjects, useTodayClasses, useOverallAttendance, useAcademicStore, useSettingsStore, useAttendanceStore, useTimetableStore, useCurrentMinute } from '@/stores';
import { findClassRecord, projectSgpa, toDateString, type OverallAttendance, type SgpaProjection } from '@/lib';
import { getFinalSgpa } from '@/lib/semesterResults';
import type { AttendanceStatus, TimetableEntryWithSubject } from '@/types';

export interface TodayData {
  firstName: string;
  todayClasses: TimetableEntryWithSubject[];
  cgpa: number;
  /** `sgpaProjection.value`, or 0 when there is nothing to base an estimate on. */
  expectedSGPA: number;
  /** This semester's SGPA with what it assumes. */
  sgpaProjection: SgpaProjection;
  isSemesterComplete: boolean;
  overallAttendance: OverallAttendance;
  streakCount: number;
  getClassAttendanceStatus: (entryId: string) => AttendanceStatus | undefined;
  markClassAttendance: (subjectId: string, entryId: string, status: AttendanceStatus) => void;
}

export function useTodayData(): TodayData {
  const profile = useProfileStore((s) => s.profile);
  const todayClasses = useTodayClasses();
  const overall = useOverallAttendance();
  const cgpa = useAcademicStore((s) => s.getCGPA());
  const streakCount = useSettingsStore((s) => s.streakCount);
  const attendanceRecords = useAttendanceStore((s) => s.records);
  const markAttendance = useAttendanceStore((s) => s.markAttendance);
  const timetableEntries = useTimetableStore((s) => s.entries);

  const firstName = profile?.name?.split(' ')[0] || 'Student';
  const todayStr = toDateString(useCurrentMinute());

  const activeSubjects = useActiveSubjects();
  const getClassAttendanceStatus = (entryId: string): AttendanceStatus | undefined => {
    const todayClass = todayClasses.find((entry) => entry.id === entryId);
    if (!todayClass) return undefined;
    return findClassRecord(
      todayClass.subjectId, { dateStr: todayStr, entryId }, { entries: timetableEntries, records: attendanceRecords }
    )?.status;
  };

  const markClassAttendance = (subjectId: string, entryId: string, status: AttendanceStatus) => {
    markAttendance(subjectId, todayStr, status, entryId);
  };

  // Looked up like the active subjects, because the academic store's own flag can lag behind the profile.
  const currentSemester = useAcademicStore((s) =>
    s.semesters.find((semester) => semester.number === (profile?.currentSemester || 1)));
  const gradeScheme = useAcademicStore((s) => s.gradeScheme);
  const settings = useSettingsStore();

  const finalSgpa = useMemo(() => getFinalSgpa(currentSemester, activeSubjects), [currentSemester, activeSubjects]);
  const sgpaProjection = useMemo(
    () => projectSgpa({ subjects: activeSubjects, scheme: gradeScheme, settings, finalSgpa }),
    [activeSubjects, gradeScheme, settings, finalSgpa]
  );

  return {
    firstName,
    todayClasses,
    cgpa,
    expectedSGPA: sgpaProjection.value ?? 0,
    sgpaProjection,
    isSemesterComplete: finalSgpa !== undefined,
    overallAttendance: overall,
    streakCount,
    getClassAttendanceStatus,
    markClassAttendance,
  };
}
