import type { TimetableGrid } from './grid';

export interface Course {
  name: string;
  code: string;
  credits: number | null;
  faculty: string;
  /** Hours or credits for practicals are printed for it. */
  hasLab: boolean;
}

/** Lectures, tutorials and practicals, as in "3-0-1". */
const LTP = /\b(\d)\s*[-–:]\s*(\d)\s*[-–:]\s*(\d)\b/;
/** Letters and digits together, or a code that still has its number to come, such as "23CS5PEXXX". */
const CODE = /^(?=.*[A-Z])(?=.*\d)[A-Z0-9/ -]{4,}$/i;
const SMALL_WORDS = new Set(['and', 'of', 'the', 'for', 'to', 'in', 'on', 'with', 'a', 'an', '&']);

/** Kinds of courses that colleges only print as letters. */
const KNOWN_KINDS: Record<string, string> = { PE: 'Professional Elective', OE: 'Open Elective', AE: 'Ability Enhancement Course', NCMC: 'Non-Credit Mandatory Course' };

/** Two practical hours make one credit. A single one can only be a credit itself. */
const getCredits = ([lectures, tutorials, practicals]: readonly number[]) => lectures + tutorials + (practicals > 1 ? practicals / 2 : practicals);

/** "Prof. RAMYA K M" in the usual spelling. Initials stay capital. */
const calmCapitals = (name: string) => name.replace(/\b[A-Z]{3,}\b/g, (word) => word.charAt(0) + word.slice(1).toLowerCase());

/** The teacher of a course. A coordinator or a list of batches next to it belongs to the class, not to the course. */
const getTeacher = (printed: string) => (/co-?ordinator|\bB\d\s*-/i.test(printed) ? '' : calmCapitals(withoutBrackets(printed)).replace(/^[-–.\s]+$/, ''));

const withoutBrackets = (text: string) => text.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();

/** "Computer Networks 3-0-1 [23CS5PCCON]" with its teacher "Prof. RAMYA K M [RKM]". */
export function readCourse({ text, faculty }: TimetableGrid['courses'][number]): Course | null {
  const inBrackets = [...text.matchAll(/\[([^\]]*)\]|\(([^)]*)\)/g)].map(([, square, round]) => (square ?? round).trim());
  const hours = text.match(LTP)?.slice(1).map(Number);
  let rest = withoutBrackets(text).replace(LTP, ' ').replace(/\s+/g, ' ').trim();
  let code = inBrackets.find((part) => CODE.test(part)) ?? '';
  if (!code) {
    // Without brackets the code stands before or after the name.
    const word = rest.split(' ').find((part) => /\d/.test(part) && CODE.test(part));
    if (word) {
      code = word;
      rest = rest.replace(word, ' ');
    }
  }
  const name = rest.replace(/^[\s:,.–-]+|[\s:,.–-]+$/g, '').replace(/\s+/g, ' ');
  if (!name) return null;
  return {
    name: KNOWN_KINDS[name.toUpperCase()] ?? name,
    code: code.replace(/\s+/g, ''),
    credits: hours ? getCredits(hours) : null,
    faculty: getTeacher(faculty),
    hasLab: (hours?.[2] ?? 0) > 0,
  };
}

const key = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/** The ways a course can be shortened in a cell: its initials with and without small words, and its printed kind. */
function getAbbreviations({ name, code }: Pick<Course, 'name' | 'code'>): string[] {
  const words = name.match(/[a-z0-9&]+/gi) ?? [];
  const initials = (list: readonly string[]) => list.map((word) => word[0]).join('');
  const kind = Object.keys(KNOWN_KINDS).find((short) => KNOWN_KINDS[short] === name) ?? '';
  return [name, code, kind, initials(words), initials(words.filter((word) => !SMALL_WORDS.has(word.toLowerCase())))].map(key).filter(Boolean);
}

/** The course a label such as "CN" stands for. Undefined when none fits, or more than one. */
export function findCourse<Known extends Pick<Course, 'name' | 'code'> & { shortName?: string }>(label: string, courses: readonly Known[]): Known | undefined {
  const wanted = key(label);
  if (wanted.length < 2) return undefined;
  const only = (matches: (course: Known) => boolean) => {
    const found = courses.filter(matches);
    return found.length === 1 ? found[0] : undefined;
  };
  return (
    only((course) => key(course.shortName ?? '') === wanted || getAbbreviations(course).includes(wanted)) ??
    // Many codes end with the abbreviation, such as "23CV5HSEVS" for "EVS".
    only((course) => wanted.length > 2 && key(course.code).endsWith(wanted)) ??
    // "Maths" for "Engineering Mathematics".
    only((course) => wanted.length > 3 && (course.name.match(/[a-z]+/gi) ?? []).some((word) => key(word).startsWith(wanted.replace(/s$/, ''))))
  );
}
