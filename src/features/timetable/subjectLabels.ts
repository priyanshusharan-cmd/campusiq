import type { ID, Subject } from '@/types';

/** The longest word that fits a day's column on a phone. */
const LONGEST_WORD = 6;

type NamedSubject = Pick<Subject, 'id' | 'name' | 'shortName' | 'code'>;

const words = (name: string) => name.trim().split(/\s+/);

/** The first short, whole word that no rival has, such as "Data" next to "Database". Cut words are hard to read. */
function getTellingWord(name: string, rivals: readonly string[]): string | undefined {
  const taken = new Set(rivals.flatMap(words).map((word) => word.toLowerCase()));
  return words(name).find((word) => word.length <= LONGEST_WORD && !taken.has(word.toLowerCase()));
}

/** Labels for a crowded week: "CN" when it is clear, otherwise something that tells "DS" and "DS" apart. */
export function getShortLabels(subjects: readonly NamedSubject[]): Map<ID, string> {
  return new Map(
    subjects.map(({ id, name, shortName, code }) => {
      const rivals = subjects.filter((other) => other.id !== id && other.shortName === shortName);
      const label = rivals.length === 0 ? shortName : (getTellingWord(name, rivals.map((rival) => rival.name)) ?? (code || shortName));
      return [id, label];
    }),
  );
}
