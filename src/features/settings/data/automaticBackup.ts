import { toDateString } from '@/lib/schedule';
import { HAS_BACKUP_FOLDER, listFiles, readFile, removeFile, writeFile } from '@/platform/backupFolder';
import { parseBackup, type Backup } from './backupFile';
import { getSavedData, hasRecords, toBackupText } from './savedData';

/** One a day, for a week. Enough to go back to before a mistake. */
const KEEP = 7;
const NAME = /^CampusIQ-(\d{4}-\d{2}-\d{2})\.json$/;

export interface AutomaticCopy {
  /** "YYYY-MM-DD" */
  date: string;
  name: string;
}

export interface ReadableCopy extends AutomaticCopy {
  backup: Backup;
}

/** The copies on this device, newest first. */
export async function listCopies(): Promise<AutomaticCopy[]> {
  const names = await listFiles();
  return names
    .flatMap((name) => {
      const date = NAME.exec(name)?.[1];
      return date ? [{ name, date }] : [];
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** The copies that can be restored, with what is in them. */
export async function readCopies(): Promise<ReadableCopy[]> {
  const copies = await Promise.all(
    (await listCopies()).map(async (copy) => {
      const result = await readFile(copy.name).then(parseBackup, () => null);
      return result?.ok ? { ...copy, backup: result.backup } : null;
    }),
  );
  return copies.filter((copy) => copy !== null);
}

export async function removeCopies(): Promise<void> {
  await Promise.all((await listCopies()).map(({ name }) => removeFile(name)));
}

let lastSaved = '';

/**
 * Keeps today's copy up to date, without asking or telling.
 * An empty app is never copied, so it cannot push out the copies from before something went wrong.
 */
export async function saveAutomaticCopy(now = new Date()): Promise<void> {
  const data = getSavedData();
  if (!HAS_BACKUP_FOLDER || !hasRecords(data)) return;
  const today = toDateString(now);
  const content = today + JSON.stringify(data);
  if (content === lastSaved) return;
  await writeFile(`CampusIQ-${today}.json`, toBackupText(data, now));
  lastSaved = content;
  await Promise.all((await listCopies()).slice(KEEP).map(({ name }) => removeFile(name)));
}
