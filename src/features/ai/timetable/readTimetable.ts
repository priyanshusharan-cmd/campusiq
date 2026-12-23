import { joinWithAnd } from '@/lib/subjectData';
import { DAY_NAMES, type DayOfWeek, type TimeSlot } from '@/types';
import { readCell, type CellClass } from './cells';
import { findCourse, readCourse, type Course } from './courses';
import type { TimetableGrid } from './grid';
import { readTable, type Span } from './table';
import { formatPeriod, readPeriods, type Period } from './times';

export interface ReadClass {
  subject: string;
  day: DayOfWeek;
  /** Empty when the photo does not show it clearly. */
  start: string;
  end: string;
  room: string;
  isLab: boolean;
  batch: string;
  /** The cell as printed. */
  printed: string;
}

export interface ReadSubject extends Course {
  shortName: string;
}

export interface ReadTimetable {
  semester: number | null;
  subjects: ReadSubject[];
  classes: ReadClass[];
  /** From the first printed period to the last. */
  hours: TimeSlot | null;
  /** What the student should know, none of which stops them from saving. */
  notes: string[];
}

export interface SavedCourse {
  name: string;
  code: string;
  shortName: string;
}

const LONGEST_SHORT_NAME = 6;
const toShortName = (label: string) => (label.length <= LONGEST_SHORT_NAME ? label : '');

/** Collects the subjects of a timetable. The printed list decides what a label means, then the student's saved subjects. */
class SubjectList {
  readonly subjects = new Map<string, ReadSubject>();
  /** Labels that are not explained anywhere. */
  readonly unlisted = new Set<string>();

  constructor(
    private readonly printed: readonly Course[],
    private readonly saved: readonly SavedCourse[]
  ) {}

  isCourse(label: string): boolean {
    return findCourse(label, this.printed) !== undefined;
  }

  add(course: Course, shortName = '', isLab = false): string {
    const known = findCourse(course.name, this.saved) ?? (course.code ? findCourse(course.code, this.saved) : undefined);
    const name = known?.name ?? course.name;
    const existing = this.subjects.get(name);
    this.subjects.set(name, { ...course, ...existing, name, hasLab: course.hasLab || isLab || (existing?.hasLab ?? false), shortName: existing?.shortName || shortName });
    return name;
  }

  /** The full name of the subject a cell is about. */
  identify({ label, isLab }: CellClass): string {
    const course = findCourse(label, this.printed);
    if (course) return this.add(course, toShortName(label), isLab);
    const known = findCourse(label, this.saved);
    if (!known && this.printed.length > 0) this.unlisted.add(isLab ? `${label} Lab` : label);
    return this.add({ name: known?.name ?? label, code: known?.code ?? '', credits: null, faculty: '', hasLab: isLab }, known?.shortName ?? toShortName(label), isLab);
  }
}

function getHours(periods: readonly (Period | null)[]): TimeSlot | null {
  const printed = periods.filter((period) => period !== null);
  const [first, last] = [printed.at(0), printed.at(-1)];
  return first && last ? { startTime: formatPeriod(first).start, endTime: formatPeriod(last).end } : null;
}

function getTimes(periods: readonly (Period | null)[], { first, last }: Span): Pick<ReadClass, 'start' | 'end'> {
  const [from, until] = [periods[first], periods[last]];
  return { start: from ? formatPeriod(from).start : '', end: until ? formatPeriod(until).end : '' };
}

/** Works out the subjects and weekly classes of a copied timetable. */
export function readTimetable(grid: TimetableGrid, saved: readonly SavedCourse[] = []): ReadTimetable {
  const { header, days } = readTable(grid);
  const periods = readPeriods(header);
  const courses = grid.courses.map(readCourse).filter((course) => course !== null);
  const subjects = new SubjectList(courses, saved);
  const classes: ReadClass[] = [];
  const activities: string[] = [];

  for (const { day, spans } of days) {
    for (const span of spans) {
      const content = readCell(span.text);
      if (content.kind === 'activity' && !subjects.isCourse(content.label)) activities.push(`${content.label} on ${DAY_NAMES[day]}`);
      if (content.kind !== 'classes') continue;
      const times = getTimes(periods, span);
      for (const entry of content.classes) classes.push({ subject: subjects.identify(entry), day, ...times, room: entry.room, isLab: entry.isLab, batch: entry.batch, printed: span.text });
    }
  }
  // Courses without a class in the table still belong to the semester.
  for (const course of courses) subjects.add(course);

  const unevenDays = [...new Set(days.filter(({ isUneven }) => isUneven).map(({ day }) => DAY_NAMES[day]))];
  const { unlisted } = subjects;
  const notes = [
    unevenDays.length > 0 ? `Compare the times on ${joinWithAnd(unevenDays)} with your timetable. The columns were hard to count there.` : null,
    unlisted.size > 0 ? `${joinWithAnd([...unlisted])} ${unlisted.size === 1 ? "isn't in the list of courses, so it became its own subject. Tap it to give it its full name." : "aren't in the list of courses, so each became its own subject. Tap one to give it its full name."}` : null,
    activities.length > 0 ? `Left out because ${activities.length === 1 ? "it isn't a subject" : "they aren't subjects"}: ${joinWithAnd(activities)}.` : null,
    courses.some(({ credits }) => credits !== null) ? 'Credits were worked out from numbers such as 3-0-1 next to the courses.' : null,
  ].filter((note) => note !== null);
  return { semester: grid.semester, subjects: [...subjects.subjects.values()], classes, hours: getHours(periods), notes };
}
