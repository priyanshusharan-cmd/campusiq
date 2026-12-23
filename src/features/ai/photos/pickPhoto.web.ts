import { launchImageLibraryAsync } from 'expo-image-picker';
import { readDroppedImage } from '@/platform/imageDrop.web';
import type { ChatPhoto } from './chatPhoto';

/** Lets the student choose a photo. Null when they close the picker. Throws with a message to show. */
export async function pickPhoto(): Promise<ChatPhoto | null> {
  const result = await launchImageLibraryAsync({ mediaTypes: ['images'] });
  if (result.canceled) return null;
  const { file } = result.assets[0];
  if (!file) throw new Error('Could not read this image. Try another file.');
  return readDroppedImage([file]);
}
