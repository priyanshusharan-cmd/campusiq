import { addDays } from 'date-fns';
import { listSemesters, getFinalSgpa, type SemesterResult } from '@/lib/semesterResults';
import { getClassesOnDate, toDateString } from '@/lib/schedule';
import { projectSgpa, type SgpaProjection } from '@/lib/sgpaProjection';
import { findClassRecord, summarizeSubjectAttendance } from '@/lib/subjectAttendance';
import { getSubjectNeeds, type SubjectNeeds } from '@/features/academics/subjectNeeds';
import { getShortLabels } from '@/features/timetable/subjectLabels';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { useAttendanceStore } from '@/stores/useAttendanceStore';
import { useProfileStore } from '@/stores/useProfileStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getActiveSubjects } from '@/stores/useSubjectStore';
import { useTimetableStore } from '@/stores/useTimetableStore';
import type { AttendanceRecord, AttendanceStatus, DayEvents, GradeScheme, SemesterBounds, Subject, SubjectAttendance, TimeSlot, TimetableEntry } from '@/types';

export interface CollegeSubject {
  subject: Subject;
  /** "CN", as in the week view. */
  label: string;
  attendance: SubjectAttendance;
  needs: SubjectNeeds;
}

export interface CollegeClass {
  entry: TimetableEntry;
  course: CollegeSubject;
}

/** Everything the offline help answers from, with the same numbers the screens show. */
export interface College {
  now: Date;
  today: string;
  semesterNumber: number;
  semester: SemesterBounds;
  hours: TimeSlot;
  events: DayEvents;
  /** This semester's subjects. */
  courses: CollegeSubject[];
  records: AttendanceRecord[];
  scheme: GradeScheme;
  cgpa: number;
  /** Results of the other semesters. */
  earlierResults: SemesterResult[];
  projection: SgpaProjection;
  getClasses: (date: string) => CollegeClass[];
  getStatus: (date: string, entry: TimetableEntry) => AttendanceStatus | undefined;
}

export const shiftDate = (date: string, days: number): string => toDateString(addDays(new Date(`${date}T12:00:00`), days));

export function readCollege(now = new Date()): College {
  const { entries, events } = useTimetableStore.getState();
  const { records } = useAttendanceStore.getState();
  const { semesters, gradeEntries, gradeScheme: scheme, getCGPA } = useAcademicStore.getState();
  const settings = useSettingsStore.getState();
  const profile = useProfileStore.getState().profile;
  const semesterNumber = profile?.currentSemester ?? 1;
  const semester: SemesterBounds = { semesterStartDate: profile?.semesterStartDate, semesterEndDate: profile?.semesterEndDate };

  const subjects = getActiveSubjects();
  const labels = getShortLabels(subjects);
  const courses = subjects.map((subject) => ({
    subject,
    label: labels.get(subject.id) || subject.name,
    attendance: summarizeSubjectAttendance(subject, settings.attendanceTarget, { entries, records, events, semester, now }),
    needs: getSubjectNeeds(subject, scheme, settings),
  }));
  const byId = new Map(courses.map((course) => [course.subject.id, course]));
  const results = listSemesters(semesters, gradeEntries, semesterNumber);

  return {
    now,
    today: toDateString(now),
    semesterNumber,
    semester,
    hours: { startTime: settings.collegeStartTime, endTime: settings.collegeEndTime },
    events: events ?? {},
    courses,
    records,
    scheme,
    cgpa: getCGPA(),
    earlierResults: results.flatMap(({ isCurrent, result }) => (result && !isCurrent ? [result] : [])),
    projection: projectSgpa({ subjects, scheme, settings, finalSgpa: getFinalSgpa(semesters.find(({ number }) => number === semesterNumber), subjects) }),
    getClasses: (date) =>
      getClassesOnDate(entries, date, { semester, events }).flatMap((entry) => {
        const course = byId.get(entry.subjectId);
        return course ? [{ entry, course }] : [];
      }),
    getStatus: (date, entry) => findClassRecord(entry.subjectId, { dateStr: date, entryId: entry.id }, { entries, records })?.status,
  };
}
