import { File } from 'expo-file-system';
import { readPhoto } from './readPhoto';

export async function readNativePastedImage(uris: string[]) {
  if (uris.length !== 1) throw new Error('Paste one image at a time.');
  const uri = uris[0];
  if (!uri.startsWith('file://')) throw new Error('The pasted photo must be a local image.');
  if (!new File(uri).exists) throw new Error('This pasted photo is no longer available. Copy it again.');
  // The preview is a data URL, so the temporary file need not survive navigation.
  return readPhoto(uri);
}
