/** Sharing subjects and timetables as JSON files. */

export type TransferKind = 'subjects' | 'timetable';

export type TransferResult =
  | { status: 'done'; message: string }
  /** The student closed the file picker or the confirmation. */
  | { status: 'cancelled' }
  /** Nothing was changed. `message` says what is wrong and what to do. */
  | { status: 'failed'; message: string };

export { exportSubjects, exportTimetable } from './exportFiles';
export { importFromFile } from './importFiles';
export { confirmReplacement, replaceSemester } from './replaceSemester';
