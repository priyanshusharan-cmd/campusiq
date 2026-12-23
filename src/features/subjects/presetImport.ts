import { subjectColors } from '@/theme/colors';
import { guessSubjectType, type ImportedSubject } from '@/features/transfer/transferFile';
import type { PresetBranch, PresetCourse } from './presets/types';

/** Lower-case words with single spaces around each, so "ce" is not found inside "science". */
const toWords = (text: string) => ` ${text.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim()} `;

/** Finds the branch a student typed in their profile. The longest matching name wins, because short ones overlap. */
export function findOwnBranch(text: string | undefined, branches: readonly PresetBranch[]): PresetBranch | undefined {
  const words = toWords(text ?? '');
  const matchLength = ({ name, aliases }: PresetBranch) =>
    Math.max(0, ...[name, ...aliases].map(toWords).filter((candidate) => words.includes(candidate)).map((candidate) => candidate.length));
  const [best] = [...branches].sort((a, b) => matchLength(b) - matchLength(a));
  return best && matchLength(best) > 0 ? best : undefined;
}

/** Courses without credits are optional activities or electives still to be named, so they start unticked. */
export const isUsuallyTaken = (course: PresetCourse) => course.credits > 0;

/** Colours follow the order of the list, so subjects of one semester look different. */
export const toImportedSubjects = (courses: readonly PresetCourse[]): ImportedSubject[] =>
  courses.map((course, index) => ({ ...course, type: guessSubjectType(course.name), faculty: '', color: subjectColors[index % subjectColors.length] }));
