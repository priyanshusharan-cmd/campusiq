import { printToFileAsync } from 'expo-print';
import { cacheDirectory, deleteAsync, moveAsync } from './fileSystem';

/** Makes a PDF under the name the student sees when sharing it, and returns where it is. */
export async function printToNamedFile({ html, name }: { html: string; name: string }): Promise<string> {
  const { uri } = await printToFileAsync({ html });
  const named = `${cacheDirectory}${name}.pdf`;
  await deleteAsync(named, { idempotent: true });
  await moveAsync({ from: uri, to: named });
  return named;
}
