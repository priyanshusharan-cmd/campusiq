import type { ImagePickerAsset } from 'expo-image-picker';

/** Twice the largest size it is shown at. About 20 KB, small enough to save with the profile. */
const SIZE = 256;

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('This photo could not be read. Try a JPEG or PNG.'));
    image.src = source;
  });
}

/** Crops the photo to a small square and returns it as a data URL, because blob URLs stop working after a reload. */
export async function saveAvatarFile(photo: ImagePickerAsset): Promise<string> {
  const image = await loadImage(photo.uri);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const edge = Math.min(image.naturalWidth, image.naturalHeight);
  canvas.getContext('2d')?.drawImage(image, (image.naturalWidth - edge) / 2, (image.naturalHeight - edge) / 2, edge, edge, 0, 0, SIZE, SIZE);
  return canvas.toDataURL('image/jpeg', 0.82);
}

/** Only data URLs survive a reload. Blob URLs of earlier versions and files of a phone's backup do not open here. */
export async function locateAvatarFile(uri: string): Promise<string | undefined> {
  return uri.startsWith('data:') ? uri : undefined;
}

export function deleteAvatarFile(_uri: string) {}
