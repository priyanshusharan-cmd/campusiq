import type { ID, Subject } from '@/types';

type NamedSubject = Pick<Subject, 'id' | 'name' | 'shortName' | 'code'>;

/** Initials with one more letter of the last word: "DSt" for Data Structures, "DSy" for Database Systems. */
function getLongerInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  const last = words.pop() ?? '';
  return [...words.map((word) => word.charAt(0).toUpperCase()), last.charAt(0).toUpperCase() + last.charAt(1).toLowerCase()].join('');
}

/** Labels for a crowded week: "CN" when it is clear, otherwise something that tells "DS" and "DS" apart. */
export function getShortLabels(subjects: readonly NamedSubject[]): Map<ID, string> {
  return new Map(
    subjects.map(({ id, name, shortName, code }) => {
      const rivals = subjects.filter((other) => other.id !== id && other.shortName === shortName);
      if (rivals.length === 0) return [id, shortName];
      const label = getLongerInitials(name);
      const isClear = rivals.every((rival) => getLongerInitials(rival.name) !== label);
      return [id, isClear ? label : code || shortName];
    }),
  );
}
