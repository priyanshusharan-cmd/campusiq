/** Reads fields of unknown JSON, and says in plain words what is wrong with one. */

export type Row = Record<string, unknown>;

/** Something in a file that stops it from being imported. The message is shown to the student. */
export class FileProblem extends Error {}

export const isRow = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Text without outer spaces. Empty when the field is missing. */
export function readText(row: Row, field: string, where: string): string {
  const value = row[field] ?? '';
  if (typeof value !== 'string') throw new FileProblem(`${where} has a ${field} that is not text.`);
  return value.trim();
}

/** Undefined when the field is missing. */
export function readNumber(row: Row, field: string, where: string): number | undefined {
  const value = row[field] ?? undefined;
  if (value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new FileProblem(`${where} has a ${field} that is not a number.`);
  return value;
}

export function readList(row: Row, field: string, itemName: string): Row[] {
  const value = row[field];
  if (!Array.isArray(value)) throw new FileProblem(`Its list of ${field === 'entries' ? 'classes' : field} is missing.`);
  return value.map((item, index) => {
    if (!isRow(item)) throw new FileProblem(`${itemName} ${index + 1} cannot be read.`);
    return item;
  });
}
