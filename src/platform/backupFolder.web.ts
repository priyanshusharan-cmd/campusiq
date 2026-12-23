/** Browsers have no folder of their own for an app, so copies are kept on phones only. */
export const HAS_BACKUP_FOLDER: boolean = false;

const unavailable = () => Promise.reject(new Error('Browsers have no backup folder.'));

export const listFiles = (): Promise<string[]> => Promise.resolve([]);
export const readFile = (_name: string): Promise<string> => unavailable();
export const removeFile = (_name: string): Promise<void> => Promise.resolve();
export const writeFile = (_name: string, _text: string): Promise<void> => unavailable();
