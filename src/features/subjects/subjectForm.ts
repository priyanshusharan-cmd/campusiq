import { DEFAULTS } from '@/constants';
import { subjectColors } from '@/theme/colors';
import { generateShortName, type Subject, type SubjectType } from '@/types';

export interface SubjectDraft {
  name: string;
  code: string;
  credits: number;
  type: SubjectType;
  faculty: string;
  description: string;
  color: string;
  /** Empty means "use the artwork that fits the name". */
  icon: string;
}

export const MAX_SUBJECT_CREDITS = 10;

/** A colour no other subject has yet, or the least used one. */
export function pickColor(used: readonly string[]): string {
  const uses = (color: string) => used.filter((item) => item.toUpperCase() === color.toUpperCase()).length;
  return subjectColors.reduce((best, color) => (uses(color) < uses(best) ? color : best));
}

export const newDraft = (color: string): SubjectDraft => ({ name: '', code: '', credits: DEFAULTS.creditsPerSubject, type: 'theory', faculty: '', description: '', color, icon: '' });

export const toDraft = ({ name, code, credits, type, faculty, description, color, icon }: Subject): SubjectDraft => ({
  name,
  code,
  credits,
  type,
  faculty,
  description: description ?? '',
  color,
  icon: typeof icon === 'string' ? icon : '',
});

/** What is saved for a draft. The short name follows the name. */
export function toSubjectData(draft: SubjectDraft) {
  const name = draft.name.trim();
  return { ...draft, name, shortName: generateShortName(name), code: draft.code.trim(), faculty: draft.faculty.trim(), description: draft.description.trim(), icon: draft.icon || undefined };
}

interface SemesterCredits {
  /** Credits of the semester's other subjects. */
  others: number;
  /** Credits this subject had when the form opened. */
  before: number;
}

export function validateSubject({ name, credits }: SubjectDraft, { others, before }: SemesterCredits): { name?: string; credits?: string } {
  const total = others + credits;
  const limit = DEFAULTS.maxCreditsPerSemester;
  // Imported semesters may already be over the limit. Only adding to it is refused.
  const exceedsLimit = total > limit && credits > before;
  return {
    ...(name.trim() ? {} : { name: 'Enter the name of the subject.' }),
    ...(exceedsLimit ? { credits: `This semester would have ${total} credits. The most it can have is ${limit}.` } : {}),
  };
}

const HIGHEST_SEMESTER = 12;

/** The semester named in a link, or the student's own when it names none. */
export function readSemester(text: string | undefined, currentSemester: number): number {
  const semester = Number(text);
  return Number.isInteger(semester) && semester >= 1 && semester <= HIGHEST_SEMESTER ? semester : currentSemester;
}
