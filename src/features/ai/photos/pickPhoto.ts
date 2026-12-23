import { launchImageLibraryAsync } from 'expo-image-picker';
import { photoFromBase64 } from '@/platform/pastedImage';
import type { ChatPhoto } from './chatPhoto';

/** Lets the student choose a photo. Null when they close the picker. Throws with a message to show. */
export async function pickPhoto(): Promise<ChatPhoto | null> {
  const result = await launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.65 });
  return result.canceled ? null : photoFromBase64(result.assets[0].base64 ?? '');
}
