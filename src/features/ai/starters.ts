import type { IconName } from '@/components/ui';

/** Questions the app can also answer without a model. */
export const STARTER_QUESTIONS: readonly { text: string; icon: IconName }[] = [
  { text: 'How many classes can I skip?', icon: 'partly-sunny-outline' },
  { text: 'What classes do I have tomorrow?', icon: 'calendar-outline' },
  { text: 'Which assignments are due?', icon: 'document-text-outline' },
  { text: 'Can I reach a 9 CGPA?', icon: 'bar-chart-outline' },
];

interface PhotoTask {
  /** On the button that starts it. */
  title: string;
  icon: IconName;
  /** Sent together with the photo. */
  request: string;
}

export const PHOTO_TASKS = {
  timetable: { title: 'Add my timetable from a photo', icon: 'camera-outline', request: 'Add the subjects and weekly classes from this timetable.' },
  marksheet: { title: 'Add my results from a marksheet', icon: 'image-outline', request: 'Import the results from this marksheet.' },
} as const satisfies Record<string, PhotoTask>;

export type PhotoTaskName = keyof typeof PHOTO_TASKS;

/** Reads the `start` route parameter, which is untrusted text. */
export const parsePhotoTask = (value: unknown): PhotoTaskName | undefined => (value === 'timetable' || value === 'marksheet' ? value : undefined);
