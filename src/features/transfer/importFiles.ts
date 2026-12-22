import type { TransferKind, TransferResult } from './index';

interface ImportOptions {
  /** The kind of file this screen expects. The other kind is refused with a pointer to the right screen. */
  expected?: TransferKind;
  semester: number;
}

/** Lets the student pick a file, checks all of it, asks before replacing anything, then saves it in one step. */
export async function importFromFile(_options: ImportOptions): Promise<TransferResult> {
  return { status: 'failed', message: 'Import is not ready yet.' };
}
