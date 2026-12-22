// Campora — useAttendanceData Hook

import { getAttendanceInsight } from '@/lib/attendanceUtils';
import { useSubjectAttendance, useOverallAttendance } from '@/stores/useAttendanceStore';

export function useAttendanceData() {
  const subjectAttendance = useSubjectAttendance();
  const overall = useOverallAttendance();

  return {
    subjectAttendance,
    overall,
    target: overall.target,
    insight: getAttendanceInsight(overall.present, overall.total, overall.target),
  };
}
