import { launchImageLibraryAsync } from 'expo-image-picker';
import { readPhoto } from '@/platform/readPhoto';
import type { ChatPhoto } from './chatPhoto';

/** Lets the student choose a photo. Null when they close the picker. Throws with a message to show. */
export async function pickPhoto(): Promise<ChatPhoto | null> {
  const result = await launchImageLibraryAsync({ mediaTypes: ['images'] });
  return result.canceled ? null : readPhoto(result.assets[0].uri);
}
