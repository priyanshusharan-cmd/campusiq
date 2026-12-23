import type { DayOfWeek } from '@/types';
import { isLabText } from './cells';
import { MERGED_ABOVE, MERGED_LEFT, type TimetableGrid } from './grid';
import { readPeriods } from './times';

/** A cell with the columns it covers. */
export interface Span {
  text: string;
  first: number;
  last: number;
}

export interface DayRow {
  day: DayOfWeek;
  spans: Span[];
  /** The row has more or fewer cells than the header, so its times may be off. */
  isUneven: boolean;
}

export interface DayTable {
  header: string[];
  days: DayRow[];
}

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const SHORT_DAYS: Record<string, DayOfWeek> = { m: 0, tu: 1, w: 2, th: 3, f: 4, s: 5, sa: 5, su: 6 };

/** "MON", "Monday", "M O N" and "Th". */
function readDay(label: string): DayOfWeek | null {
  const letters = label.toLowerCase().replace(/[^a-z]/g, '');
  const day = DAYS.findIndex((name) => letters.startsWith(name));
  return day >= 0 ? (day as DayOfWeek) : (SHORT_DAYS[letters] ?? null);
}

const countDays = (labels: readonly string[]) => labels.filter((label) => readDay(label) !== null).length;
const countTimes = (labels: readonly string[]) => readPeriods(labels).filter(Boolean).length;

type Table = Pick<TimetableGrid, 'header' | 'rows'>;

/** Some copies include the corner above the days in the header. */
function dropCorner({ header, rows }: Table): Table {
  const hasCorner = rows.length > 0 && rows.filter(({ cells }) => cells.length === header.length - 1).length > rows.length / 2;
  return { header: hasCorner ? header.slice(1) : header, rows };
}

/** Turns a table with the days along the top, so that every row is a day. Merges change direction with it. */
function putDaysInRows({ header, rows }: Table): Table {
  if (countDays(header) <= countDays(rows.map(({ label }) => label))) return { header, rows };
  const turn = (cell: string) => (cell === MERGED_ABOVE ? MERGED_LEFT : cell === MERGED_LEFT ? MERGED_ABOVE : cell);
  return { header: rows.map(({ label }) => label), rows: header.map((label, column) => ({ label, cells: rows.map(({ cells }) => turn(cells[column] ?? '')) })) };
}

/** A header can have two lines: the numbers of the periods, and their times in the row below. */
function findTimeRow({ header, rows }: Table): string[] {
  const candidates = [header, ...rows.filter(({ label }) => readDay(label) === null).map(({ cells }) => cells)];
  return candidates.reduce((best, candidate) => (countTimes(candidate) > countTimes(best) ? candidate : best));
}

function findSpans(cells: readonly string[]): Span[] {
  const spans: Span[] = [];
  cells.forEach((text, column) => {
    const previous = spans.at(-1);
    const isNextTo = previous !== undefined && previous.last === column - 1;
    // A merged lab is sometimes copied into each of its columns. Two lectures in a row are two classes.
    if (isNextTo && (text === MERGED_LEFT || (text === previous.text && isLabText(text)))) previous.last = column;
    else if (text !== '' && text !== MERGED_LEFT && text !== MERGED_ABOVE) spans.push({ text, first: column, last: column });
  });
  return spans;
}

/** Brings the ways timetables are laid out into one: a row for each day, a column for each period. */
export function readTable(grid: TimetableGrid): DayTable {
  const table = putDaysInRows(dropCorner(grid));
  const header = findTimeRow(table);
  const days: DayRow[] = [];
  for (const { label, cells } of table.rows) {
    // A day can have a second row, for other batches.
    const day = readDay(label) ?? (label === '' || label === MERGED_ABOVE ? days.at(-1)?.day : undefined);
    if (day !== undefined && cells !== header) days.push({ day, spans: findSpans(cells.slice(0, header.length)), isUneven: cells.length !== header.length });
  }
  return { header, days };
}
