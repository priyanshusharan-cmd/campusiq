import type { IconName } from '@/components/ui';

/** Questions the app can also answer without a model. */
export const STARTER_QUESTIONS: readonly string[] = ['How many classes can I skip?', 'What classes do I have tomorrow?', 'What do I need for an 8.5 SGPA?', 'Can I reach a 9 CGPA?'];

interface PhotoTask {
  /** On the button that starts it. */
  title: string;
  /** Names its own page. */
  screen: string;
  icon: IconName;
  /** Sent together with the photo. */
  request: string;
}

export const PHOTO_TASKS = {
  timetable: { title: 'Add My Timetable from a Photo', screen: 'Timetable Photo', icon: 'camera-outline', request: 'Add the subjects and weekly classes from this timetable.' },
  marksheet: { title: 'Add My Results from a Marksheet', screen: 'Marksheet Photo', icon: 'image-outline', request: 'Import the results from this marksheet.' },
} as const satisfies Record<string, PhotoTask>;

export type PhotoTaskName = keyof typeof PHOTO_TASKS;
