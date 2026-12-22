import { addDays, format } from 'date-fns';
import { getClassesOnDate, toDateString } from '@/lib/schedule';
import { useAcademicStore, useAssignmentStore, useAttendanceStore, useExamStore, useProfileStore, useSettingsStore, useSubjectStore, useTimetableStore } from '@/stores';
import type { AssessmentComponent, ClassType, DayOfWeek } from '@/types';

interface DemoSubject {
  key: string;
  name: string;
  code: string;
  credits: number;
  faculty: string;
  color: string;
  isLab?: boolean;
  /** Marks out of 50 before the semester exam. */
  internal: number;
  /** One class in this many was missed. */
  missesEvery: number;
}

const SUBJECTS: readonly DemoSubject[] = [
  { key: 'DS', name: 'Data Structures', code: 'CS401', credits: 3, faculty: 'Dr. Anil Kumar', color: '#D8401F', internal: 43, missesEvery: 6.3 },
  { key: 'CN', name: 'Computer Networks', code: 'CS402', credits: 3, faculty: 'Dr. Meera Rao', color: '#2050E0', internal: 38, missesEvery: 6.3 },
  { key: 'EM', name: 'Engineering Mathematics', code: 'MA401', credits: 4, faculty: 'Prof. Sunita Iyer', color: '#8A5A00', internal: 31, missesEvery: 3.5 },
  { key: 'DB', name: 'Database Systems', code: 'CS403', credits: 3, faculty: 'Dr. Farhan Ali', color: '#B52A78', internal: 45, missesEvery: 12 },
  { key: 'LB', name: 'Database Lab', code: 'CS404', credits: 1, faculty: 'Dr. Farhan Ali', color: '#0A7A5E', isLab: true, internal: 40, missesEvery: 8 },
];

/** Monday to Saturday: subject and starting hour. */
const WEEK: readonly (readonly (readonly [key: string, hour: number])[])[] = [
  [['DS', 9], ['DB', 11], ['CN', 14]],
  [['DS', 9], ['CN', 11], ['EM', 13], ['LB', 15]],
  [['DB', 9], ['EM', 11], ['DS', 14]],
  [['CN', 9], ['EM', 13], ['DB', 15]],
  [['EM', 9], ['DS', 10], ['CN', 13]],
  [['DB', 9], ['LB', 10]],
];

const ROOMS: Record<string, string> = { DS: 'Room 201', CN: 'Room 202', EM: 'Room 203', DB: 'Room 204', LB: 'Lab 2' };
const PAST_SEMESTERS = [7.9, 8.3, 8.4];
const SEMESTER = 4;
const DAYS_BEFORE_TODAY = 60;

const clock = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

const componentsFor = ({ key, internal }: DemoSubject): AssessmentComponent[] => [
  { id: `demo-internal-${key}`, name: 'Internal marks', type: 'standalone', maxMarks: 50, weight: 50, earnedMarks: internal },
  { id: `demo-final-${key}`, name: 'Semester exam', type: 'standalone', maxMarks: 50, weight: 50 },
];

/** Fills an empty app with one believable semester. Never touches a visitor's own data. */
export function loadDemoData() {
  if (useProfileStore.getState().profile || useSubjectStore.getState().subjects.length > 0) return;
  const today = new Date();
  const dateIn = (days: number) => format(addDays(today, days), 'yyyy-MM-dd');

  useProfileStore.getState().setProfile({
    name: 'Alex',
    college: 'CampusIQ Demo University',
    branch: 'Computer Science',
    currentSemester: SEMESTER,
    enrollmentNumber: 'DEMO-2026',
    semesterStartDate: dateIn(-DAYS_BEFORE_TODAY),
    semesterEndDate: dateIn(75),
    totalSemesters: 8,
  });
  useSettingsStore.setState({ onboardingCompleted: true, cloudAiEnabled: false, attendanceTarget: 75, collegeStartTime: '09:00', collegeEndTime: '17:00' });

  const academic = useAcademicStore.getState();
  PAST_SEMESTERS.forEach((sgpa, index) => academic.addSemester({ name: `Semester ${index + 1}`, number: index + 1, sgpa, totalCredits: 20 }));
  academic.addSemester({ name: `Semester ${SEMESTER}`, number: SEMESTER, isCurrent: true });

  const subjectIds = new Map(
    SUBJECTS.map((subject) => {
      const { id } = useSubjectStore.getState().addSubject({
        name: subject.name,
        code: subject.code,
        credits: subject.credits,
        faculty: subject.faculty,
        color: subject.color,
        type: subject.isLab ? 'lab' : 'theory',
        semesterId: String(SEMESTER),
        components: componentsFor(subject),
      });
      return [subject.key, id] as const;
    }),
  );
  const idOf = (key: string) => subjectIds.get(key) ?? '';

  WEEK.forEach((classes, day) =>
    classes.forEach(([key, hour]) => {
      const type: ClassType = key === 'LB' ? 'lab' : 'lecture';
      useTimetableStore.getState().addEntry({ subjectId: idOf(key), dayOfWeek: day as DayOfWeek, startTime: clock(hour), endTime: clock(hour + 1), room: ROOMS[key], type });
    }),
  );

  markPastClasses(today, idOf);

  const { addAssignment } = useAssignmentStore.getState();
  addAssignment({ title: 'Build a binary search tree', subjectId: idOf('DS'), dueDate: dateIn(3), priority: 'high', notes: 'Sample assignment. Try editing or completing it.' });
  addAssignment({ title: 'Design a campus database', subjectId: idOf('DB'), dueDate: dateIn(6), priority: 'medium' });
  useExamStore.getState().addExam({ subjectId: idOf('CN'), type: 'midsem', date: dateIn(8), startTime: '10:00', room: 'Hall A', syllabus: 'Network layers, routing and transport protocols' });
}

/** Marks every class before today, missing them at each subject's own rate. */
function markPastClasses(today: Date, idOf: (key: string) => string) {
  const { entries } = useTimetableStore.getState();
  const { markAttendance } = useAttendanceStore.getState();
  const held = new Map<string, number>();
  const rates = new Map(SUBJECTS.map(({ key, missesEvery }) => [idOf(key), missesEvery]));

  for (let daysAgo = DAYS_BEFORE_TODAY; daysAgo > 0; daysAgo -= 1) {
    const date = toDateString(addDays(today, -daysAgo));
    for (const entry of getClassesOnDate(entries, date)) {
      const count = (held.get(entry.subjectId) ?? 0) + 1;
      held.set(entry.subjectId, count);
      const rate = rates.get(entry.subjectId) ?? Infinity;
      const missed = Math.floor(count / rate) > Math.floor((count - 1) / rate);
      markAttendance(entry.subjectId, date, missed ? 'absent' : 'present', entry.id);
    }
  }
}
