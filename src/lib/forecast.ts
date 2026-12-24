import { formatPercent } from './percent';

/** How an attendance situation is shown: as weather, and in one plain sentence. */

export type Weather = 'clear' | 'cloudy' | 'rain' | 'unknown';

/** At or below this many misses left, the forecast turns cloudy. */
const FEW_MISSES = 2;

export interface AttendanceOutlook {
  totalClasses: number;
  percentage: number;
  target: number;
  /** Infinity when the target is 0. */
  canMiss: number;
  /** Infinity when the target can no longer be reached. */
  needToAttend: number;
}

export function getWeather({ totalClasses, percentage, target, canMiss }: AttendanceOutlook): Weather {
  if (totalClasses === 0) return 'unknown';
  if (percentage < target) return 'rain';
  return canMiss <= FEW_MISSES ? 'cloudy' : 'clear';
}

const plural = (count: number, one: string, many = `${one}s`) => (count === 1 ? one : many);

/** Row-length status, such as "Can Miss 3 More" or "Attend the Next 4 Classes". */
export function describeOutlook(outlook: AttendanceOutlook): string {
  const { totalClasses, percentage, target, canMiss, needToAttend } = outlook;
  if (totalClasses === 0) return 'No Classes Yet';
  if (percentage < target) {
    if (!Number.isFinite(needToAttend)) return `Can't Get Back to ${target}%`;
    return needToAttend === 1 ? 'Attend the Next Class' : `Attend the Next ${needToAttend} Classes`;
  }
  if (!Number.isFinite(canMiss)) return 'No Limit on Misses';
  return canMiss === 0 ? "Can't Miss the Next One" : `Can Miss ${canMiss} More`;
}

/** The same status in a few words, to follow a room: "Room 202, Can Miss 3". */
export function describeOutlookBriefly(outlook: AttendanceOutlook): string {
  const { totalClasses, percentage, target, canMiss } = outlook;
  if (totalClasses === 0) return 'No Classes Yet';
  if (percentage < target || canMiss === 0) return "Don't Miss It";
  return Number.isFinite(canMiss) ? `Can Miss ${canMiss}` : 'No Limit on Misses';
}

export interface SkipAnswer {
  title: string;
  detail: string;
}

/** The answer to "can I skip the next class?", with what it costs. */
export function answerSkip(outlook: AttendanceOutlook, percentageIfSkipped: number): SkipAnswer {
  const { totalClasses, percentage, target, canMiss, needToAttend } = outlook;
  const now = formatPercent(percentage, target);
  const after = formatPercent(percentageIfSkipped, target);

  if (totalClasses === 0) {
    return { title: 'Go to This One', detail: 'It is your first class in this subject, so it sets your attendance.' };
  }
  if (percentage < target) {
    const recovery = Number.isFinite(needToAttend)
      ? `Attend ${needToAttend === 1 ? 'it' : `the next ${needToAttend}`} to get back to ${target}%.`
      : `You can no longer reach ${target}%, so every class counts.`;
    return { title: "Don't Miss This One", detail: `You are at ${now}. ${recovery}` };
  }
  if (canMiss === 0) {
    return { title: "Don't Miss This One", detail: `Skipping it takes you from ${now} to ${after}, below your ${target}% target.` };
  }
  if (!Number.isFinite(canMiss)) return { title: 'You Can Skip This One', detail: `It takes you from ${now} to ${after}.` };
  const left = canMiss - 1;
  const leftText = left === 0 ? 'That would be your last miss.' : `You would have ${left} ${plural(left, 'miss', 'misses')} left.`;
  return { title: 'You Can Skip This One', detail: `It takes you from ${now} to ${after}. ${leftText}` };
}
