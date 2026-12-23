import { getDocumentAsync } from 'expo-document-picker';
import { EncodingType, readAsStringAsync } from '@/platform/fileSystem';

/** The text of the file the student picks, or null when they pick none. Throws when it cannot be opened. */
export async function pickTextFile(): Promise<string | null> {
  // Phones often do not recognise .json files by type, so any file can be picked and is checked after.
  const { assets } = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  return assets?.[0] ? readAsStringAsync(assets[0].uri, { encoding: EncodingType.UTF8 }) : null;
}
