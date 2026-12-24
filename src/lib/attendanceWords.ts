import type { AttendanceStatus } from '@/types';

/** What each mark is called, everywhere in the app. */
export const STATUS_LABELS: Record<AttendanceStatus, string> = { present: 'Attended', absent: 'Missed', cancelled: 'Cancelled', holiday: 'Holiday' };

/** What a mark is called: a class still to come is a plan, not a fact. */
export const getMarkLabel = (status: AttendanceStatus, isPlan: boolean): string =>
  isPlan && status === 'present' ? 'Going' : isPlan && status === 'absent' ? 'Skipping' : STATUS_LABELS[status];
