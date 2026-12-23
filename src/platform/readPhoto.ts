import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { AIImage } from '@/features/ai/services/aiService';

/** Enough to read small print in a timetable, and far below the size limit. The web shrinks photos to the same size. */
const MAX_EDGE = 2400;

/** Reads a photo from the phone and shrinks it when it is large, as every photo from a camera is. */
export async function readPhoto(uri: string): Promise<AIImage & { uri: string }> {
  const photo = ImageManipulator.manipulate(uri);
  let image = await photo.renderAsync().catch(() => {
    throw new Error('Could not read this photo. Try another one.');
  });
  if (Math.max(image.width, image.height) > MAX_EDGE) {
    image = await photo.resize(image.width > image.height ? { width: MAX_EDGE } : { height: MAX_EDGE }).renderAsync();
  }
  const { base64: data } = await image.saveAsync({ base64: true, compress: 0.8, format: SaveFormat.JPEG });
  if (!data) throw new Error('Could not read this photo. Try another one.');
  return { uri: `data:image/jpeg;base64,${data}`, data, mimeType: 'image/jpeg' };
}
