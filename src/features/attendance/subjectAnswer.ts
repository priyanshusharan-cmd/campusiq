import { calcAttendancePercentage, calcCanMiss, calcNeedToAttend, simulateAttendance, simulateAttending } from '@/lib/attendanceUtils';
import { getWeather, type Weather } from '@/lib/forecast';
import type { SubjectAttendance } from '@/types';
import type { Answer } from './overview';
import { formatPercent } from '@/lib/percent';
import type { Recovery } from './recovery';

const nextClasses = (count: number) => (count === 1 ? 'the next class' : `the next ${count} classes`);

function describeRecovery({ target, needToAttend }: SubjectAttendance, recovery: Recovery | null): Answer {
  if (!Number.isFinite(needToAttend)) return { title: `You Can't Get Back to ${target}%`, detail: 'One miss is already too many for this target.' };
  const title = needToAttend === 1 ? 'Attend the Next One to Be Safe' : `Attend the Next ${needToAttend} to Be Safe`;
  const last = recovery?.steps.at(-1);
  if (!recovery || !last) return { title, detail: `That gets you back to ${target}%.` };
  // The forecast strip follows this line.
  if (recovery.reachesTarget) return { title, detail: 'What happens if you go to each one:' };
  const left = recovery.steps.length;
  return {
    title: `You Can't Get Back to ${target}%`,
    detail: `Going to ${left === 1 ? 'the one class' : `all ${left} classes`} left gets you to ${formatPercent(last.percentage, target)}:`,
  };
}

/** The first thing on a subject's page: what to do about its attendance. */
export function answerSubject(attendance: SubjectAttendance, recovery: Recovery | null): Answer {
  const { totalClasses, present, percentage, target, canMiss } = attendance;
  if (totalClasses === 0) return { title: 'No Classes Counted Yet', detail: 'Attendance starts after the first class.' };
  if (percentage < target) return describeRecovery(attendance, recovery);
  if (!Number.isFinite(canMiss)) return { title: 'You Can Miss Any Class', detail: 'Your target is 0%, so there is no limit.' };

  const change = `Missing the next one takes you from ${formatPercent(percentage, target)} to ${formatPercent(calcAttendancePercentage(present, totalClasses + 1), target)}`;
  if (canMiss === 0) return { title: "Don't Miss the Next One", detail: `${change}, below your ${target}% target.` };
  return { title: canMiss === 1 ? 'You Can Miss One More' : `You Can Miss ${canMiss} More`, detail: `${change}.` };
}

export type WhatIfPlan = 'miss' | 'attend';

interface WhatIf extends Answer {
  weather: Weather;
}

/** Where a subject would stand after missing or attending some classes in a row. */
export function describeWhatIf({ present, totalClasses, target }: SubjectAttendance, plan: WhatIfPlan, count: number): WhatIf {
  const { newPresent, newTotal, newPercentage: percentage } = (plan === 'miss' ? simulateAttendance : simulateAttending)(present, totalClasses, count);
  const canMiss = calcCanMiss(newPresent, newTotal, target);
  const needToAttend = calcNeedToAttend(newPresent, newTotal, target);
  const weather = getWeather({ totalClasses: newTotal, percentage, target, canMiss, needToAttend });
  const title = `You Would Be at ${formatPercent(percentage, target)}`;

  if (percentage < target) {
    const recovery = Number.isFinite(needToAttend) ? `You would have to attend ${nextClasses(needToAttend)} after that.` : 'You could not get back to it.';
    return { weather, title, detail: `Below your ${target}% target. ${recovery}` };
  }
  const left = canMiss === 0 ? 'You could not miss another one.' : Number.isFinite(canMiss) ? `You could still miss ${canMiss} more.` : '';
  return { weather, title, detail: `That meets your ${target}% target. ${left}`.trim() };
}
