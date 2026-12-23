import { isWithinHours } from '@/lib/schedule';
import { countOf } from '@/lib/subjectData';
import type { TimeSlot } from '@/types';
import type { AcademicActionDraft, ActionChange, ActionClass, ActionSubject } from '../services/actionDraft';
import type { TimetableGrid } from './grid';
import type { Course } from './courses';
import { readTimetable, type ReadClass, type ReadTimetable, type SavedCourse } from './readTimetable';

const toSubject = ({ name, code, faculty, credits, shortName, hasLab }: Course): ActionSubject => ({
  id: '', name, code, faculty, credits, shortName, description: '', room: '', color: '', icon: '',
  type: hasLab ? 'lab' : '',
  typeEvidence: hasLab ? `${name} LAB` : '',
});

const toClass = ({ subject, day, start, end, room, isLab, batch, printed }: ReadClass): ActionClass => ({
  subject, day, start, end, room, batch, date: '', color: '',
  type: isLab ? 'lab' : 'lecture',
  sourceLabel: printed,
  // The list of courses in the photo already says which course a lab belongs to.
  mappedFrom: '',
  mappingConfirmed: true,
});

/** "I'm in batch B2" settles which of the parallel labs are the student's. */
const findBatch = (request: string) => request.match(/\b(?:batch\s*[-:]?\s*([a-z]?\d{1,2})|(b\d))\b/i)?.slice(1).find(Boolean)?.toUpperCase();

export const keepBatch = <Entry extends { batch?: string }>(classes: readonly Entry[], batch: string): Entry[] =>
  classes.filter((entry) => !entry.batch || entry.batch === batch).map((entry) => ({ ...entry, batch: '' }));

interface ImportOptions {
  request: string;
  semester: number;
  saved: readonly SavedCourse[];
  /** The college day in Settings. */
  collegeHours?: TimeSlot;
}

const toHoursChange = (field: string, value: string): ActionChange => ({ target: 'settings', id: '', operation: 'update', field, value });

/** The printed day is right when classes fall outside the one in Settings. A college that is open past midnight keeps its hours. */
function correctCollegeHours({ classes, hours }: ReadTimetable, collegeHours?: TimeSlot): ActionChange[] {
  if (!hours || !collegeHours || collegeHours.endTime < collegeHours.startTime) return [];
  const isOutside = classes.some(({ start, end }) => start && end && !isWithinHours({ startTime: start, endTime: end }, collegeHours));
  if (!isOutside) return [];
  return [
    ...(hours.startTime < collegeHours.startTime ? [toHoursChange('collegeStartTime', hours.startTime)] : []),
    ...(hours.endTime > collegeHours.endTime ? [toHoursChange('collegeEndTime', hours.endTime)] : []),
  ];
}

/** Turns a copied timetable into changes to check. Throws when the photo does not hold what is needed. */
export function draftFromTimetable(grid: TimetableGrid, { request, semester, saved, collegeHours }: ImportOptions): AcademicActionDraft {
  const read = readTimetable(grid, saved);
  if (read.classes.length === 0 && read.subjects.length === 0) throw new Error("This photo doesn't look like a weekly timetable. Choose one that shows the days and times, or say what it is, such as “add my exams from this photo”.");
  if (read.classes.length > 0 && read.classes.every(({ start, end }) => !start || !end)) throw new Error("The class times can't be read in this photo. Choose one that includes the row with the times, straight and sharp.");
  const batch = findBatch(request);
  const classes = batch && read.classes.some((entry) => entry.batch === batch) ? keepBatch(read.classes, batch) : read.classes;
  return {
    message: `I found ${countOf(classes.length, 'weekly class', 'weekly classes')} and ${countOf(read.subjects.length, 'subject')}.`,
    notes: read.notes,
    semester: read.semester ?? semester,
    subjects: read.subjects.map(toSubject),
    classes: classes.map(toClass),
    changes: correctCollegeHours(read, collegeHours),
    results: [], attendanceRanges: [], assignments: [], exams: [], attendance: [],
    reportedSgpa: null, reportedCredits: null,
  };
}
