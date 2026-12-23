import { parsePastedImage } from '@/platform/pastedImage';
import type { ChatPhoto } from './chatPhoto';

const PHOTO_AS_TEXT = /data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+/;

/** Some keyboards paste a photo as a very long text. Separates it from what the student wrote. */
export function extractPastedPhoto(text: string): { text: string; photo?: ChatPhoto } {
  const [encoded] = PHOTO_AS_TEXT.exec(text) ?? [];
  if (!encoded) return { text };
  try {
    return { text: text.replace(encoded, '').trim(), photo: parsePastedImage(encoded) };
  } catch {
    // Not a photo after all, so it stays the student's text.
    return { text };
  }
}
