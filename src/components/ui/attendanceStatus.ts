import type { AttendanceStatus } from '@/types';
import type { ThemeColors } from '@/theme';
import type { IconName } from './Icon';

/** `assumed` is a past class nobody marked, which counts as attended. */
export type DayMark = AttendanceStatus | 'assumed' | 'exam' | 'mixed';

interface StatusLook {
  label: string;
  icon: IconName;
  background: keyof ThemeColors;
  color: keyof ThemeColors;
}

/** One look per status, so a colour never means two things. Icon and label carry it without colour. */
export const statusLooks: Record<DayMark, StatusLook> = {
  present: { label: 'Attended', icon: 'checkmark', background: 'successSoft', color: 'success' },
  assumed: { label: 'Not marked, counted as attended', icon: 'checkmark', background: 'surfaceMuted', color: 'textSecondary' },
  absent: { label: 'Missed', icon: 'close', background: 'dangerSoft', color: 'danger' },
  cancelled: { label: 'Cancelled', icon: 'remove', background: 'warningSoft', color: 'warning' },
  holiday: { label: 'Holiday', icon: 'sunny', background: 'primarySoft', color: 'onPrimarySoft' },
  exam: { label: 'Exam day', icon: 'ribbon', background: 'primarySoft', color: 'onPrimarySoft' },
  mixed: { label: 'Some attended, some missed', icon: 'contrast', background: 'warningSoft', color: 'warning' },
};
