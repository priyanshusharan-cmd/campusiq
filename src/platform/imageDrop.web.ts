import type { AIImage } from '@/features/ai/services/aiService';

const MAX_BYTES = 3 * 1024 * 1024;
const MAX_BASE64 = 4194304;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
/** Long enough to keep the small print of a timetable readable. */
const MAX_EDGE = 2400;

/** Redraws a large photo at a smaller size. Phone cameras easily go over the limit. */
async function shrinkPhoto(file: Blob): Promise<Blob> {
  if (typeof createImageBitmap !== 'function') throw new Error('Choose an image smaller than 3 MB.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const smaller = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  if (!smaller || smaller.size > MAX_BYTES) throw new Error('This photo is too large even after shrinking it. Crop it to smaller than 3 MB.');
  return smaller;
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read this image.')));
    reader.onerror = () => reject(new Error('Could not read this image. Try another file.'));
    reader.onabort = () => reject(new Error('Image loading was cancelled.'));
    reader.readAsDataURL(file);
  });
}

/** Turns a dropped, pasted or picked file into a photo for the assistant. Its data URL doubles as the preview. */
export async function readDroppedImage(files: ArrayLike<File>): Promise<AIImage & { uri: string }> {
  if (files.length !== 1) throw new Error('Add one image at a time.');
  const file = files[0];
  if (!PHOTO_TYPES.includes(file.type)) throw new Error('Choose a JPEG, PNG, or WebP image.');
  const uri = await readAsDataUrl(file.size > MAX_BYTES ? await shrinkPhoto(file) : file);
  const data = uri.slice(uri.indexOf(',') + 1);
  // The bytes decide, because a renamed file keeps the wrong type.
  const mimeType = data.startsWith('/9j/') ? 'image/jpeg' : data.startsWith('iVBORw0KGgo') ? 'image/png' : data.startsWith('UklGR') ? 'image/webp' : null;
  if (!mimeType || !data.length || data.length > MAX_BASE64) throw new Error('Choose a valid JPEG, PNG, or WebP image up to 3 MB.');
  return { uri: `data:${mimeType};base64,${data}`, data, mimeType };
}
