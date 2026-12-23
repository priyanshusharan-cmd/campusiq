import type { ID, DayOfWeek, ClassType } from './common';

export interface TimetableEntry {
  id: ID;
  subjectId: ID;
  dayOfWeek: DayOfWeek; // For recurring weekly classes
  date?: string;        // "YYYY-MM-DD" For specific extra classes
  /** First day a weekly class counts, "YYYY-MM-DD". Without one it counts from the semester start. */
  startsOn?: string;
  /** Last day of a weekly class that moved to another day. It stays saved for the attendance of the weeks before. */
  endsOn?: string;
  startTime: string;    // "09:00"
  endTime: string;      // "10:00"
  room: string;
  type: ClassType;
  color?: string; // Optional custom color for the class
}

/** A day without regular classes. */
export type DayEvent = 'holiday' | 'exam';

/** Day events by date, "YYYY-MM-DD". */
export type DayEvents = Record<string, DayEvent>;

/** First and last day of classes, "YYYY-MM-DD". A profile can be passed as is. */
export interface SemesterBounds {
  semesterStartDate?: string;
  semesterEndDate?: string;
}

// Enriched entry with subject data (used in UI)
export interface TimetableEntryWithSubject extends TimetableEntry {
  subjectName: string;
  subjectShortName: string;
  subjectColor: string;
  subjectIcon?: any;
  faculty: string;
}
