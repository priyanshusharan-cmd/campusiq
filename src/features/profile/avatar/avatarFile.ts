import { File, Paths } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';

const inDocuments = (name: string) => new File(Paths.document, name);
const fileName = (uri: string) => uri.split('/').pop() ?? '';

/** Copies the photo out of the cache, which the system may empty at any time. */
async function keep(uri: string): Promise<string> {
  const copy = inDocuments(`avatar-${Date.now()}.jpg`);
  await new File(uri).copy(copy);
  return copy.uri;
}

export const saveAvatarFile = (photo: ImagePickerAsset): Promise<string> => keep(photo.uri);

/**
 * Where the photo is now, or undefined when it is gone. The documents folder moves when iOS updates the app,
 * and photos from earlier versions of CampusIQ still sit in the cache.
 */
export async function locateAvatarFile(uri: string): Promise<string | undefined> {
  const current = inDocuments(fileName(uri));
  if (current.exists) return current.uri;
  return new File(uri).exists ? keep(uri) : undefined;
}

export function deleteAvatarFile(uri: string) {
  const file = inDocuments(fileName(uri));
  if (file.exists) file.delete();
}
