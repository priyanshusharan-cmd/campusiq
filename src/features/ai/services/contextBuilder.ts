import { addDays, differenceInCalendarDays, parseISO } from 'date-fns';
import { getClassesOnDate, getWeeklyClasses, timeToMinutes, toDateString } from '@/lib/schedule';
import { summarizeSubjectAttendance } from '@/lib/subjectAttendance';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { useAssignmentStore } from '@/stores/useAssignmentStore';
import { useAttendanceStore } from '@/stores/useAttendanceStore';
import { useExamStore } from '@/stores/useExamStore';
import { useProfileStore } from '@/stores/useProfileStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useSubjectStore } from '@/stores/useSubjectStore';
import { useTimetableStore } from '@/stores/useTimetableStore';
import { DAY_NAMES, type DayOfWeek, type ID, type TimetableEntry } from '@/types';

/** Scorecards store numbers as typed text. Blank means "not entered". */
const toNumber = (text: string | undefined): number | null => (text ? Number(text) : null);

type NameSubject = (id: ID) => string | undefined;

/** "11:15-12:10 Computer Networks, room 405". Classes of deleted subjects are left out. */
function describeClasses(entries: readonly TimetableEntry[], getName: NameSubject): string[] {
  return [...entries].sort((a, b) => a.startTime.localeCompare(b.startTime)).flatMap(({ subjectId, startTime, endTime, room, type }) => {
    const name = getName(subjectId);
    return name ? [`${startTime}-${endTime} ${name}${type === 'lab' ? ' lab' : ''}${room ? `, room ${room}` : ''}`] : [];
  });
}

/** The week, and the next two days with holidays and extra classes, so that the AI never has to work out a date. */
function describeTimetable(now: Date, getName: NameSubject) {
  const { entries, events } = useTimetableStore.getState();
  const semester = useProfileStore.getState().profile;
  const describeDay = (date: Date) => {
    const day = toDateString(date);
    return { date: day, day: DAY_NAMES[(date.getDay() + 6) % 7], event: events?.[day] ?? null, classes: describeClasses(getClassesOnDate(entries, day, { semester, events }), getName) };
  };
  const minutes = now.getHours() * 60 + now.getMinutes();
  const today = getClassesOnDate(entries, toDateString(now), { semester, events });
  const week = Object.fromEntries(DAY_NAMES.map((name, day) => [name, describeClasses(getWeeklyClasses(entries, day as DayOfWeek), getName)] as const).filter(([, classes]) => classes.length > 0));
  return {
    week,
    today: { ...describeDay(now), stillToCome: describeClasses(today.filter(({ startTime }) => timeToMinutes(startTime) > minutes), getName) },
    tomorrow: describeDay(addDays(now, 1)),
    comingHolidays: Object.entries(events ?? {}).filter(([date]) => date >= toDateString(now)).sort().slice(0, 10).map(([date, type]) => ({ date, type })),
  };
}

function describeDeadlines(now: Date, getName: NameSubject) {
  const today = toDateString(now);
  const daysUntil = (date: string) => differenceInCalendarDays(parseISO(date), parseISO(today));
  const { exams } = useExamStore.getState();
  const { assignments } = useAssignmentStore.getState();
  return {
    exams: exams.filter(({ date }) => date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 20)
      .map(({ subjectId, type, date, startTime, room, syllabus }) => ({ subject: getName(subjectId), type, date, daysLeft: daysUntil(date), start: startTime || null, room: room || null, syllabus: syllabus?.slice(0, 300) || null })),
    openAssignments: assignments.filter(({ status }) => status !== 'completed').sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 20)
      .map(({ title, subjectId, dueDate, priority }) => ({ title, subject: getName(subjectId), due: dueDate || null, daysLeft: dueDate ? daysUntil(dueDate) : null, priority })),
  };
}

/** The student's saved facts, with the same numbers the app shows. Everything that needs counting is already counted. */
export function buildAcademicContext(now = new Date()) {
  const academic = useAcademicStore.getState();
  const { entries, events } = useTimetableStore.getState();
  const { records } = useAttendanceStore.getState();
  const { attendanceTarget, targetCGPA } = useSettingsStore.getState();
  const profile = useProfileStore.getState().profile;
  const semesterNumber = profile?.currentSemester ?? 1;
  const currentSemester = academic.semesters.find((semester) => semester.number === semesterNumber);
  const saved = useSubjectStore.getState().subjects;
  const isCurrent = ({ semesterId }: { semesterId: string }) => semesterId === String(semesterNumber);
  const getCurrentName: NameSubject = (id) => saved.find((subject) => subject.id === id && isCurrent(subject))?.name;

  const subjects = saved.map((subject) => {
    const semester = academic.semesters.find(({ number }) => String(number) === subject.semesterId);
    const grade = academic.gradeEntries.find((entry) => entry.subjectId === subject.id && entry.semesterId === semester?.id);
    const scorecard = semester?.sgpaSubjects?.find((row) => row.id === subject.id);
    // The timetable and semester dates belong to the current semester, so older subjects have no attendance to count.
    const summary = isCurrent(subject) ? summarizeSubjectAttendance(subject, attendanceTarget, { entries, events, records, semester: profile ?? undefined, now }) : null;

    return {
      name: subject.name,
      code: subject.code,
      teacher: subject.faculty || null,
      credits: subject.credits,
      semester: subject.semesterId,
      attendance: summary && {
        present: summary.present,
        absent: summary.absent,
        totalClasses: summary.totalClasses,
        percentage: Math.round(summary.percentage),
        target: summary.target,
        canStillSkip: summary.canMiss,
        mustAttendInARow: summary.needToAttend,
      },
      grade: grade?.grade ?? null,
      gradePoint: grade?.gradePoint ?? toNumber(scorecard?.gradePoint),
      marksPercent: toNumber(scorecard?.totalMarks),
    };
  });

  return {
    now: `${DAY_NAMES[(now.getDay() + 6) % 7]} ${toDateString(now)} ${now.toTimeString().slice(0, 5)}`,
    currentSemester: currentSemester?.name ?? `Semester ${semesterNumber}`,
    semesterDates: profile?.semesterStartDate ? { from: profile.semesterStartDate, to: profile.semesterEndDate } : null,
    sgpa: currentSemester?.sgpa ?? null,
    cgpa: academic.getCGPA(),
    targetCGPA: targetCGPA || null,
    semesters: academic.semesters.map(({ number, name, sgpa, totalCredits }) => ({ number, name, sgpa: sgpa ?? null, totalCredits: totalCredits ?? null })),
    subjects,
    timetable: describeTimetable(now, getCurrentName),
    ...describeDeadlines(now, getCurrentName),
  };
}
