import { addDays, differenceInCalendarDays, format, isValid, parseISO } from 'date-fns';
import type { Profile } from '@/stores';

/** What the student can fill in, during setup and later. Dates are "YYYY-MM-DD" or empty. */
export interface ProfileValues {
  name: string;
  email: string;
  dob: string;
  enrollmentNumber: string;
  college: string;
  branch: string;
  section: string;
  currentSemester: number | undefined;
  semesterStartDate: string;
  semesterEndDate: string;
}

export type ProfileErrors = Partial<Record<keyof ProfileValues, string>>;

export interface ProfileFieldProps {
  values: ProfileValues;
  errors: ProfileErrors;
  onChange: (changes: Partial<ProfileValues>) => void;
}

export const MAX_SEMESTER = 12;
const MAX_SEMESTER_DAYS = 366;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const isDate = (value: string) => DATE.test(value) && isValid(parseISO(value));
const savedDate = (value = '') => (isDate(value) ? value : '');

export function toProfileValues(profile: Profile | null): ProfileValues {
  return {
    name: profile?.name ?? '',
    email: profile?.email ?? '',
    dob: savedDate(profile?.dob),
    enrollmentNumber: profile?.enrollmentNumber ?? '',
    college: profile?.college ?? '',
    branch: profile?.branch ?? '',
    section: profile?.section ?? '',
    currentSemester: profile?.currentSemester,
    semesterStartDate: savedDate(profile?.semesterStartDate),
    semesterEndDate: savedDate(profile?.semesterEndDate),
  };
}

export type SemesterDates = Pick<ProfileValues, 'semesterStartDate' | 'semesterEndDate'>;

/**
 * Usual dates for a semester in India: August to December, or mid January to May.
 * A starting point to correct, so a new student does not have to pick two dates.
 */
export function suggestSemesterDates(today: string, semester?: number): SemesterDates {
  const [year, month] = today.split('-').map(Number);
  const isEven = semester !== undefined && semester % 2 === 0;
  const isSpring = month < 6 || (month === 12 && isEven);
  if (!isSpring) return { semesterStartDate: `${year}-08-01`, semesterEndDate: `${year}-12-31` };
  const springYear = month === 12 ? year + 1 : year;
  return { semesterStartDate: `${springYear}-01-15`, semesterEndDate: `${springYear}-05-31` };
}

/** Dates for the semester after one that ends on `lastEnd`, which never overlap with it. */
export function suggestNextDates(today: string, semester: number, lastEnd: string | undefined): SemesterDates {
  const dayAfter = lastEnd && isDate(lastEnd) ? format(addDays(parseISO(lastEnd), 1), 'yyyy-MM-dd') : today;
  const dates = suggestSemesterDates(dayAfter > today ? dayAfter : today, semester);
  return dates.semesterStartDate < dayAfter ? { ...dates, semesterStartDate: dayAfter } : dates;
}

export function validateSemesterDates({ semesterStartDate, semesterEndDate }: SemesterDates): ProfileErrors {
  const errors: ProfileErrors = {};
  if (!isDate(semesterStartDate)) errors.semesterStartDate = 'Choose the first day of the semester.';
  if (!isDate(semesterEndDate)) errors.semesterEndDate = 'Choose the last day of the semester.';
  if (errors.semesterStartDate || errors.semesterEndDate) return errors;
  const days = differenceInCalendarDays(parseISO(semesterEndDate), parseISO(semesterStartDate));
  if (days <= 0) return { semesterEndDate: 'The last day must be after the first day.' };
  return days > MAX_SEMESTER_DAYS ? { semesterEndDate: 'That is more than a year. Check both dates.' } : {};
}

function validateBirthDate(dob: string, today: string): string | undefined {
  if (!dob) return undefined;
  return isDate(dob) && dob < today && dob >= '1940-01-01' ? undefined : 'Check this date.';
}

const isSemester = (value: number | undefined) => value !== undefined && Number.isInteger(value) && value >= 1 && value <= MAX_SEMESTER;

/** Only the semester and its dates are needed to count attendance. Everything else is optional, but must make sense. */
export function validateProfile(values: ProfileValues, today: string): ProfileErrors {
  const checks: ProfileErrors = {
    email: values.email.trim() && !EMAIL.test(values.email.trim()) ? 'Check the email. It should look like name@college.edu.' : undefined,
    dob: validateBirthDate(values.dob, today),
    currentSemester: isSemester(values.currentSemester) ? undefined : 'Choose your semester.',
    ...validateSemesterDates(values),
  };
  return Object.fromEntries(Object.entries(checks).filter(([, message]) => message !== undefined));
}

export function hasChanges(values: ProfileValues, saved: ProfileValues): boolean {
  return JSON.stringify(values) !== JSON.stringify(saved);
}

/** Values as they are saved: without stray spaces. */
export function toProfile(values: ProfileValues): Partial<Profile> {
  return {
    ...values,
    name: values.name.trim(),
    email: values.email.trim(),
    enrollmentNumber: values.enrollmentNumber.trim(),
    college: values.college.trim(),
    branch: values.branch.trim(),
    section: values.section.trim(),
    currentSemester: values.currentSemester ?? 1,
  };
}
