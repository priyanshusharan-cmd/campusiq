import { getAbbreviations } from '../timetable/courses';
import type { CollegeSubject } from './college';
import { isSameWord } from './spelling';

/** Short words that are also initials of courses, such as "is" for Information Systems. In small letters they are just words. */
const EVERYDAY = new Set('all am an and any app are as ask at bad big but be by can day did do for end get go had has her he hi his how i if in is it its last lab last leave may me my new no not now of old one off on or our out per put say see set so sgpa tell ten than that the this to too top two up us was we what when who why will with yes you'.split(' '));
/** Words of a question that also appear in names, such as "class" or "final". */
const QUESTION_WORDS = new Set('attendance attend first class classes course courses credit credits final finals free from grade grades have holiday lecture lectures marks miss morning much need next schedule score semester skip subject subjects teacher teaches test time timetable today tomorrow week what when where which will with yesterday'.split(' '));
const LONGEST_NAME = 8;

const toWords = (text: string): string[] => text.match(/[a-z0-9&]+/gi) ?? [];
const toKey = (words: readonly string[]): string => words.join('').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Names and initials written out in full: "Computer Networks", "CN" or "23CS5PCCON". The longest match wins. */
function takeNames(words: string[], courses: readonly CollegeSubject[]): CollegeSubject[] {
  const known = courses.map((course) => ({ course, keys: new Set([...getAbbreviations(course.subject), toKey([course.label])]) }));
  const found: CollegeSubject[] = [];
  for (let length = Math.min(LONGEST_NAME, words.length); length > 0; length--) {
    for (let start = 0; start + length <= words.length; start++) {
      const part = words.slice(start, start + length);
      const key = toKey(part);
      const isEveryday = length === 1 && EVERYDAY.has(part[0]);
      if (key.length < 2 || isEveryday) continue;
      const matches = known.filter(({ keys }) => keys.has(key));
      if (matches.length === 0) continue;
      found.push(...matches.map(({ course }) => course));
      words.splice(start, length, '');
    }
  }
  return found;
}

/** "networks", "maths" or "databse": part of a name, also with a small slip. */
function matchesWord(typed: string, word: string): boolean {
  if (typed.length < 3 || EVERYDAY.has(typed)) return false;
  if (typed.length === 3) return word.startsWith(typed);
  const stem = typed.replace(/s$/, '');
  return isSameWord(typed, word) || (stem.length >= 4 && word.startsWith(stem));
}

/** Courses named by some of their words. "Database lab" is one of them, "database" alone can be two. */
function takeParts(words: string[], courses: readonly CollegeSubject[]): CollegeSubject[] {
  const found: CollegeSubject[] = [];
  let left = words.map((word) => word.toLowerCase()).filter((word) => word === 'lab' || !QUESTION_WORDS.has(word));
  for (;;) {
    const matches = courses
      .filter((course) => !found.includes(course))
      .map((course) => {
        const name = toWords(course.subject.name).map((word) => word.toLowerCase());
        const used = left.filter((typed) => name.some((word) => matchesWord(typed, word)));
        return { course, used, count: used.length > 0 && left.includes('lab') && name.includes('lab') ? used.length + 1 : used.length };
      });
    const best = Math.max(0, ...matches.map(({ count }) => count));
    if (best === 0) return found;
    const chosen = matches.filter(({ count }) => count === best);
    found.push(...chosen.map(({ course }) => course));
    const used = new Set(chosen.flatMap((match) => match.used));
    left = left.filter((word) => !used.has(word));
  }
}

/** The courses a question is about, in the order of the subject list. */
export function findCourses(question: string, courses: readonly CollegeSubject[]): CollegeSubject[] {
  const words = toWords(question);
  const found = new Set(takeNames(words, courses));
  takeParts(words.filter(Boolean), courses.filter((course) => !found.has(course))).forEach((course) => found.add(course));
  return courses.filter((course) => found.has(course));
}
