import { lightColors, mix, type ThemeColors } from '@/theme';
import type { AttendanceStatus } from '@/types';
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

/** The same marks in the two words a calendar legend has room for. */
export const legendLabels: Record<DayMark, string> = {
  present: 'Attended',
  absent: 'Missed',
  mixed: 'Some missed',
  assumed: 'Not marked',
  cancelled: 'Cancelled',
  holiday: 'Holiday',
  exam: 'Exam day',
};

/** What a mark is called: a class still to come is a plan, not a fact. */
export const getMarkLabel = (status: AttendanceStatus, isPlan: boolean): string =>
  isPlan && status === 'present' ? 'Going' : isPlan && status === 'absent' ? 'Skipping' : statusLooks[status].label;

/** How a calendar day is drawn: a filled disc, a ring, or both. */
interface DayDisc {
  fill?: string;
  ring?: string;
  text: string;
  /** Crosses the number out, for a class that did not take place. */
  strike?: boolean;
}

/** The same in both themes, dark enough for white numbers and light enough to stand out at night. */
const SLATE = mix(lightColors.rain, lightColors.textPrimary, 0.2);

/** Attended is a light disc and missed a dark one, so they differ without colour too. A ring means "not marked". */
export function getDayDisc(mark: DayMark, colors: ThemeColors): DayDisc {
  const sun = mix(colors.sun, colors.white, 0.25);
  switch (mark) {
    case 'present':
      return { fill: sun, text: lightColors.textPrimary };
    case 'assumed':
      return { ring: sun, text: colors.textPrimary };
    case 'absent':
      return { fill: SLATE, text: colors.white };
    case 'mixed':
      return { fill: SLATE, ring: sun, text: colors.white };
    case 'cancelled':
      return { fill: colors.track, text: colors.textSecondary, strike: true };
    case 'holiday':
      return { fill: colors.primarySoft, text: colors.onPrimarySoft };
    case 'exam':
      return { ring: colors.primary, text: colors.onPrimarySoft };
  }
}
