import { rangesOverlap, toMinuteRange, toTimeText, type MinuteRange } from '@/features/classes/classTime';
import { formatShortTime } from '@/lib/dateUtils';
import type { TimeSlot } from '@/types';

const HOUR = 60;
const DAY = 24 * HOUR;
/** Shorter gaps are breaks between classes, not free time. */
const SHORTEST_FREE = 30;
/** Keeps a class with broken times visible. */
const SHORTEST_CLASS = 15;

/** Hours to show, in whole hours of minutes after midnight. `end` passes 24:00 for overnight colleges. */
export type DayWindow = MinuteRange;

interface PlacedClass<T> extends MinuteRange {
  item: T;
  /** Position among the classes that overlap, from the left. */
  lane: number;
  /** How many classes share the width. */
  lanes: number;
}

interface TimelineSpan {
  window: DayWindow;
  /** Where the current time falls, or null when it is outside the college day. */
  now: number | null;
}

/**
 * From the first class to the end of the last one, in whole hours. While college is open the current
 * time is included, so the sun stays in view. Without classes, the whole college day.
 */
export function getTimelineSpan(slots: readonly TimeSlot[], collegeHours: TimeSlot, now: Date | null): TimelineSpan {
  const college = toMinuteRange(collegeHours, collegeHours);
  const ranges = slots.length > 0 ? slots.map((slot) => toMinuteRange(slot, collegeHours)) : [college];
  const opens = Math.min(college.start, ...ranges.map(({ start }) => start));
  const closes = Math.max(college.end, ...ranges.map(({ end }) => end));
  const minute = now ? now.getHours() * HOUR + now.getMinutes() : NaN;
  const nowMinute = [minute, minute + DAY].find((candidate) => candidate >= opens && candidate <= closes) ?? null;

  const points = [...ranges.flatMap(({ start, end }) => [start, end]), ...(nowMinute === null ? [] : [nowMinute])];
  const start = Math.floor(Math.min(...points) / HOUR) * HOUR;
  const end = Math.ceil(Math.max(...points) / HOUR) * HOUR;
  return { window: { start, end: Math.max(end, start + HOUR) }, now: nowMinute };
}

const HOUR_HEIGHT = 66;
const TALLEST_HOUR = 100;
/** Two lines of text and the space around a block. */
const FULL_CLASS_HEIGHT = 54;

/** Points per hour. Short classes make the day taller, up to a limit, so their text still fits. */
export function getHourHeight(placed: readonly MinuteRange[]): number {
  const shortest = Math.min(HOUR, ...placed.map(({ start, end }) => end - start));
  return Math.min(TALLEST_HOUR, Math.max(HOUR_HEIGHT, (FULL_CLASS_HEIGHT * HOUR) / shortest));
}

export function getHourMarks({ start, end }: DayWindow): number[] {
  return Array.from({ length: (end - start) / HOUR + 1 }, (_, index) => start + index * HOUR);
}

/** Splits classes into runs where each one overlaps another in the same run. */
function groupOverlapping<T extends MinuteRange>(sorted: readonly T[]): T[][] {
  const groups: T[][] = [];
  let groupEnd = -Infinity;
  for (const range of sorted) {
    if (range.start < groupEnd) groups[groups.length - 1].push(range);
    else groups.push([range]);
    groupEnd = Math.max(groupEnd, range.end);
  }
  return groups;
}

/** Puts overlapping classes side by side, using as few lanes as possible. */
export function placeClasses<T>(items: readonly T[], getSlot: (item: T) => TimeSlot, collegeHours: TimeSlot): PlacedClass<T>[] {
  const ranges = items
    .map((item) => {
      const { start, end } = toMinuteRange(getSlot(item), collegeHours);
      return { item, start, end: Math.max(end, start + SHORTEST_CLASS) };
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);

  return groupOverlapping(ranges).flatMap((group) => {
    const laneEnds: number[] = [];
    const placed = group.map((range) => {
      const free = laneEnds.findIndex((end) => end <= range.start);
      const lane = free === -1 ? laneEnds.length : free;
      laneEnds[lane] = range.end;
      return { ...range, lane };
    });
    return placed.map((range) => ({ ...range, lanes: laneEnds.length }));
  });
}

/** Stretches of time without a class, in order. */
export function getGaps(taken: readonly MinuteRange[], window: DayWindow): MinuteRange[] {
  const gaps: MinuteRange[] = [];
  let free = window.start;
  for (const range of [...taken].sort((a, b) => a.start - b.start)) {
    if (range.start - free >= SHORTEST_FREE) gaps.push({ start: free, end: range.start });
    free = Math.max(free, range.end);
  }
  if (window.end - free >= SHORTEST_FREE) gaps.push({ start: free, end: window.end });
  return gaps;
}

const LUNCH = { earliest: 11.5 * HOUR, latest: 14 * HOUR, longest: 90 };

/** "Lunch" for the short midday break, otherwise "Free until 3:00". */
export function nameGap({ start, end }: MinuteRange): string {
  const isLunch = start >= LUNCH.earliest && start < LUNCH.latest && end - start <= LUNCH.longest;
  return isLunch ? 'Lunch' : `Free until ${formatShortTime(toTimeText(end))}`;
}

/** Cuts a gap at whole hours, so each piece is a natural time to start a class. */
export function splitIntoSlots({ start, end }: MinuteRange): MinuteRange[] {
  const cuts = [start];
  for (let hour = Math.ceil((start + SHORTEST_FREE) / HOUR) * HOUR; end - hour >= SHORTEST_FREE; hour += HOUR) cuts.push(hour);
  return cuts.map((cut, index) => ({ start: cut, end: cuts[index + 1] ?? end }));
}

export const isFreeAt = (minute: number, taken: readonly MinuteRange[]): boolean =>
  !taken.some((range) => rangesOverlap(range, { start: minute, end: minute + 1 }));

/** How light it is outside, from 0 at night through 1 at sunrise and sunset to 3 at midday. */
const DAYLIGHT: readonly (readonly [minute: number, light: number])[] = [
  [5 * HOUR, 0],
  [6.5 * HOUR, 1],
  [9 * HOUR, 1],
  [11 * HOUR, 2],
  [12.5 * HOUR, 3],
  [14 * HOUR, 2],
  [16 * HOUR, 1],
  [18.5 * HOUR, 1],
  [20.5 * HOUR, 0],
];

export function getDaylight(minute: number): number {
  const time = minute % DAY;
  const next = DAYLIGHT.findIndex(([at]) => at > time);
  if (next <= 0) return 0;
  const [fromTime, fromLight] = DAYLIGHT[next - 1];
  const [toTime, toLight] = DAYLIGHT[next];
  return fromLight + ((time - fromTime) / (toTime - fromTime)) * (toLight - fromLight);
}
