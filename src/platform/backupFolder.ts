import { deleteAsync, documentDirectory, EncodingType, makeDirectoryAsync, readAsStringAsync, readDirectoryAsync, writeAsStringAsync } from '@/platform/fileSystem';

/** On an iPhone the student can see this folder in the Files app, under "On My iPhone". */
const FOLDER = `${documentDirectory ?? ''}Backups/`;

/** Browsers have no folder of their own for an app, so copies are kept on phones only. */
export const HAS_BACKUP_FOLDER = documentDirectory !== null;

/** Names of the files in the folder. None when it was never made. */
export const listFiles = (): Promise<string[]> => readDirectoryAsync(FOLDER).catch(() => []);
export const readFile = (name: string) => readAsStringAsync(FOLDER + encodeURIComponent(name), { encoding: EncodingType.UTF8 });
export const removeFile = (name: string) => deleteAsync(FOLDER + encodeURIComponent(name), { idempotent: true });
export async function writeFile(name: string, text: string): Promise<void> {
  await makeDirectoryAsync(FOLDER, { intermediates: true });
  await writeAsStringAsync(FOLDER + encodeURIComponent(name), text, { encoding: EncodingType.UTF8 });
}
