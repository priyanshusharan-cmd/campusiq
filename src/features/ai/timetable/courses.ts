import type { TimetableGrid } from './grid';

export interface Course {
  name: string;
  code: string;
  credits: number | null;
  faculty: string;
  /** Hours or credits for practicals are printed for it. */
  hasLab: boolean;
  /** The abbreviation, when the list has one. */
  shortName: string;
}

type PrintedCourse = TimetableGrid['courses'][number];

/** Lectures, tutorials and practicals, as in "3-0-1". */
export const LTP = /\b(\d)\s*[-–:]\s*(\d)\s*[-–:]\s*(\d)\b/;
/** Letters and digits together, or a code that still has its number to come, such as "23CS5PEXXX". */
const CODE = /^(?=.*[A-Z])(?=.*\d)[A-Z0-9/ -]{4,}$/i;
/** A column with nothing but the credits. */
const CREDITS = /^\d{1,2}(?:\.\d)?$/;
const CREDITS_AT_END = /\s(\d(?:\.\d)?)$/;
const ABBREVIATION = /^[A-Z][A-Z0-9&/.-]{1,7}$/;
const SMALL_WORDS = new Set(['and', 'of', 'the', 'for', 'to', 'in', 'on', 'with', 'a', 'an', '&']);

/** Kinds of courses that colleges only print as letters. */
const KNOWN_KINDS: Record<string, string> = { PE: 'Professional Elective', OE: 'Open Elective', AE: 'Ability Enhancement Course', NCMC: 'Non-Credit Mandatory Course' };

/** Two practical hours make one credit. A single one can only be a credit itself. */
const getCredits = ([lectures, tutorials, practicals]: readonly number[]) => lectures + tutorials + (practicals > 1 ? practicals / 2 : practicals);

/** "Prof. RAMYA K M" in the usual spelling. Initials stay capital. */
const calmCapitals = (name: string) => name.replace(/\b[A-Z]{3,}\b/g, (word) => word.charAt(0) + word.slice(1).toLowerCase());

const withoutBrackets = (text: string) => text.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
const trimMarks = (text: string) => text.replace(/^[\s:,.–-]+|[\s:,.–-]+$/g, '').replace(/\s+/g, ' ');

/** The teacher of a course. A coordinator or a list of batches next to it belongs to the class, not to the course. */
const getTeacher = (printed: string) => (/co-?ordinator|\bB\d\s*-/i.test(printed) ? '' : calmCapitals(withoutBrackets(printed)).replace(/^[-–.\s]+$/, ''));

interface NameParts {
  name: string;
  code: string;
  credits: number | null;
  shortName: string;
}

/** "CN | Computer Networks | 23CS5PCCON | 4", in any order. */
function readColumns(columns: readonly string[]): NameParts {
  const code = columns.find((column) => CODE.test(column)) ?? '';
  const credits = columns.findLast((column) => CREDITS.test(column));
  const words = columns.filter((column) => column !== code && !CREDITS.test(column));
  const name = words.reduce((longest, column) => (column.length > longest.length ? column : longest), '');
  return { name, code, credits: credits ? Number(credits) : null, shortName: words.find((column) => column !== name && ABBREVIATION.test(column)) ?? '' };
}

/** "Computer Networks [23CS5PCCON]" and "23CS5PCCON Computer Networks 4". */
function readText(text: string, inBrackets: readonly string[], hasCreditsAtEnd: boolean): NameParts {
  let name = text;
  let code = inBrackets.find((part) => CODE.test(part)) ?? '';
  const credits = hasCreditsAtEnd ? name.match(CREDITS_AT_END)?.[1] : undefined;
  if (credits) name = name.replace(CREDITS_AT_END, '');
  if (!code) {
    code = name.split(' ').find((word) => /\d/.test(word) && CODE.test(word)) ?? '';
    name = name.replace(code, ' ');
  }
  return { name, code, credits: credits ? Number(credits) : null, shortName: '' };
}

function readCourse({ text, faculty }: PrintedCourse, hasCreditsAtEnd: boolean): Course | null {
  const inBrackets = [...text.matchAll(/\[([^\]]*)\]|\(([^)]*)\)/g)].map(([, square, round]) => (square ?? round).trim());
  const hours = text.match(LTP)?.slice(1).map(Number);
  const plain = withoutBrackets(text).replace(LTP, ' ').replace(/\s+/g, ' ').trim();
  const columns = plain.split('|').map(trimMarks).filter(Boolean);
  const parts = columns.length > 1 ? readColumns(columns) : readText(plain, inBrackets, hasCreditsAtEnd);
  const name = trimMarks(parts.name);
  if (!name) return null;
  return {
    name: KNOWN_KINDS[name.toUpperCase()] ?? name,
    code: (parts.code || (inBrackets.find((part) => CODE.test(part)) ?? '')).replace(/\s+/g, ''),
    credits: hours ? getCredits(hours) : parts.credits,
    faculty: getTeacher(faculty),
    hasLab: (hours?.[2] ?? 0) > 0,
    shortName: parts.shortName,
  };
}

/** The list of courses. A number after nearly every one is its credits. After only a few it belongs to the name, as in "Mathematics 3". */
export function readCourses(printed: readonly PrintedCourse[]): Course[] {
  const withNumber = printed.filter(({ text }) => CREDITS_AT_END.test(withoutBrackets(text)));
  const hasCreditsAtEnd = printed.length > 1 && withNumber.length > printed.length * 0.7;
  return printed.map((course) => readCourse(course, hasCreditsAtEnd)).filter((course) => course !== null);
}

const key = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

type Findable = Pick<Course, 'name' | 'code'> & { shortName?: string };

/** The ways a course can be shortened in a cell: its initials with and without small words, and its printed kind. */
export function getAbbreviations({ name, code, shortName = '' }: Findable): string[] {
  const words = name.match(/[a-z0-9&]+/gi) ?? [];
  const initials = (list: readonly string[]) => list.map((word) => word[0]).join('');
  const kind = Object.keys(KNOWN_KINDS).find((short) => KNOWN_KINDS[short] === name) ?? '';
  return [name, code, shortName, kind, initials(words), initials(words.filter((word) => !SMALL_WORDS.has(word.toLowerCase())))].map(key).filter(Boolean);
}

/** The course a label such as "CN" stands for. Undefined when none fits, or more than one. */
export function findCourse<Known extends Findable>(label: string, courses: readonly Known[]): Known | undefined {
  const wanted = key(label);
  if (wanted.length < 2) return undefined;
  const only = (matches: (course: Known) => boolean) => {
    const found = courses.filter(matches);
    return found.length === 1 ? found[0] : undefined;
  };
  return (
    only((course) => getAbbreviations(course).includes(wanted)) ??
    // Many codes end with the abbreviation, such as "23CV5HSEVS" for "EVS".
    only((course) => wanted.length > 2 && key(course.code).endsWith(wanted)) ??
    // "RM" for "Research Methodology and IPR", and "Project Work" for "Project Work 1".
    only((course) => getAbbreviations(course).some((short) => short.startsWith(wanted))) ??
    // "Maths" for "Engineering Mathematics".
    only((course) => wanted.length > 3 && (course.name.match(/[a-z]+/gi) ?? []).some((word) => key(word).startsWith(wanted.replace(/s$/, ''))))
  );
}
