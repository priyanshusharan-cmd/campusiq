import type { AIImage } from '@/features/ai/services/aiService';

const MAX_BASE64 = 4194304;

const getImageType = (data: string): AIImage['mimeType'] | null =>
  data.startsWith('/9j/') ? 'image/jpeg' : data.startsWith('iVBORw0KGgo') ? 'image/png' : data.startsWith('UklGR') ? 'image/webp' : null;

export function parsePastedImage(rawUri: string): AIImage & { uri: string } {
  const uri = rawUri.trim().replace(/[\r\n\s]+/g, '');
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(uri);
  if (!match) throw new Error('Paste a JPEG, PNG or WebP image.');
  const [, declaredType, data] = match;
  if (data.length > MAX_BASE64) throw new Error('Choose an image smaller than 3 MB.');
  const mimeType = getImageType(data);
  if (!mimeType || mimeType !== declaredType || data.length % 4 !== 0) throw new Error('Could not read this image. Try Add photo instead.');
  return { uri, data, mimeType };
}

/** A photo from the phone's library, which gives its bytes without saying what they are. */
export function photoFromBase64(data: string): AIImage & { uri: string } {
  const mimeType = getImageType(data);
  if (!mimeType) throw new Error('Choose a JPEG, PNG or WebP photo.');
  if (data.length > MAX_BASE64) throw new Error('This photo is larger than 3 MB. Crop it, or take a screenshot of it, and try again.');
  return { uri: `data:${mimeType};base64,${data}`, data, mimeType };
}
