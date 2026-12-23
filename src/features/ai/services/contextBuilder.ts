import { summarizeSubjectAttendance } from '@/lib/subjectAttendance';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { useAttendanceStore } from '@/stores/useAttendanceStore';
import { useProfileStore } from '@/stores/useProfileStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useSubjectStore } from '@/stores/useSubjectStore';
import { useTimetableStore } from '@/stores/useTimetableStore';

/** Scorecards store numbers as typed text. Blank means "not entered". */
const toNumber = (text: string | undefined): number | null => (text ? Number(text) : null);

/** The student's saved facts, with the same attendance numbers the app shows. */
export function buildAcademicContext() {
  const academic = useAcademicStore.getState();
  const { entries, events } = useTimetableStore.getState();
  const { records } = useAttendanceStore.getState();
  const profile = useProfileStore.getState().profile;
  const defaultTarget = useSettingsStore.getState().attendanceTarget;
  const semesterNumber = profile?.currentSemester ?? 1;
  const currentSemester = academic.semesters.find((semester) => semester.number === semesterNumber);

  const subjects = useSubjectStore.getState().subjects.map((subject) => {
    const semester = academic.semesters.find(({ number }) => String(number) === subject.semesterId);
    const grade = academic.gradeEntries.find((entry) => entry.subjectId === subject.id && entry.semesterId === semester?.id);
    const scorecard = semester?.sgpaSubjects?.find((row) => row.id === subject.id);
    // The timetable and semester dates belong to the current semester, so older subjects have no attendance to count.
    const isCurrent = subject.semesterId === String(semesterNumber);
    const summary = isCurrent ? summarizeSubjectAttendance(subject, defaultTarget, { entries, events, records, semester: profile ?? undefined }) : null;

    return {
      name: subject.name,
      credits: subject.credits,
      semester: subject.semesterId,
      attendance: summary && {
        present: summary.present,
        absent: summary.absent,
        totalClasses: summary.totalClasses,
        percentage: Math.round(summary.percentage),
        target: summary.target,
      },
      grade: grade?.grade ?? null,
      gradePoint: grade?.gradePoint ?? toNumber(scorecard?.gradePoint),
      marksPercent: toNumber(scorecard?.totalMarks),
    };
  });

  return {
    currentSemester: currentSemester?.name ?? `Semester ${semesterNumber}`,
    sgpa: currentSemester?.sgpa ?? null,
    cgpa: academic.getCGPA(),
    semesters: academic.semesters.map(({ number, name, sgpa, totalCredits }) => ({ number, name, sgpa: sgpa ?? null, totalCredits: totalCredits ?? null })),
    subjects,
  };
}
