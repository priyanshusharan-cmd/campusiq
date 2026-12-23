import { cacheDirectory, EncodingType, writeAsStringAsync } from '@/platform/fileSystem';
import { isAvailableAsync, shareAsync } from '@/platform/sharing';
import { getSavedData } from './savedData';

const FILE_NAME = 'CampusIQ_Backup.json';

/** Shares or downloads everything the student has saved, as one readable file. Throws with a message to show. */
export async function exportBackup(): Promise<void> {
  if (!(await isAvailableAsync())) throw new Error('This device cannot share files.');
  const uri = `${cacheDirectory}${FILE_NAME}`;
  const content = { exportedAt: new Date().toISOString(), ...getSavedData() };
  await writeAsStringAsync(uri, JSON.stringify(content, null, 2), { encoding: EncodingType.UTF8 });
  await shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Export CampusIQ data' });
}
