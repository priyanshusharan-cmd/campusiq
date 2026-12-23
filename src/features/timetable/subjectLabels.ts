import type { ID, Subject } from '@/types';

/** As much of a name as fits in a day's column on a phone. */
const LONGEST_START = 6;

type NamedSubject = Pick<Subject, 'id' | 'name' | 'shortName' | 'code'>;

/** The shortest start of the name that no rival shares, such as "Data" and "Datab". */
function getUniqueStart(name: string, rivals: readonly string[]): string | undefined {
  const start = (text: string, length: number) => text.slice(0, length).trim().toLowerCase();
  for (let length = 4; length <= LONGEST_START; length += 1) {
    if (!rivals.some((rival) => start(rival, length) === start(name, length))) return name.slice(0, length).trim();
  }
  return undefined;
}

/** Labels for a crowded week: "CN" when it is clear, otherwise something that tells "DS" and "DS" apart. */
export function getShortLabels(subjects: readonly NamedSubject[]): Map<ID, string> {
  return new Map(
    subjects.map(({ id, name, shortName, code }) => {
      const rivals = subjects.filter((other) => other.id !== id && other.shortName === shortName);
      const label = rivals.length === 0 ? shortName : (getUniqueStart(name, rivals.map((rival) => rival.name)) ?? (code || shortName));
      return [id, label];
    }),
  );
}
