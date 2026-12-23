import { getDocumentAsync } from 'expo-document-picker';
import { EncodingType, readAsStringAsync } from '@/platform/fileSystem';
import type { TransferKind, TransferResult } from './index';
import { confirmReplacement, replaceSemester } from './replaceSemester';
import { parseTransferFile, type TransferFile } from './transferFile';

interface ImportOptions {
  /** The kind of file this screen expects. The other kind is refused with a pointer to the right screen. */
  expected?: TransferKind;
  semester: number;
}

const WRONG_KIND: Record<TransferKind, string> = {
  subjects: 'This file has subjects but no timetable. Import it from the Subjects screen instead.',
  timetable: 'This file has a whole timetable. Import it from the Timetable screen instead.',
};

const refuse = (reason: string): TransferResult => ({ status: 'failed', message: `${reason} Nothing was changed.` });

/** The text of the file the student picks, or null when they pick none. */
async function pickFile(): Promise<string | null> {
  // Phones often do not recognise .json files by type, so any file can be picked and is checked after.
  const { assets } = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  return assets?.[0] ? readAsStringAsync(assets[0].uri, { encoding: EncodingType.UTF8 }) : null;
}

function findMismatch({ kind, semester }: TransferFile, options: ImportOptions): string | null {
  if (options.expected && kind !== options.expected) return WRONG_KIND[kind];
  if (semester !== undefined && semester !== options.semester) return `This file is for semester ${semester}, but you are importing into semester ${options.semester}.`;
  return null;
}

/** Lets the student pick a file, checks all of it, asks before replacing anything, then saves it in one step. */
export async function importFromFile(options: ImportOptions): Promise<TransferResult> {
  let text: string | null;
  try {
    text = await pickFile();
  } catch {
    return refuse('The file could not be opened. Try choosing it again.');
  }
  if (text === null) return { status: 'cancelled' };

  const result = parseTransferFile(text);
  if (!result.ok) return refuse(`This file cannot be imported. ${result.problem}`);
  const mismatch = findMismatch(result.file, options);
  if (mismatch) return refuse(mismatch);

  const { kind, subjects, classes } = result.file;
  const content = { semester: options.semester, subjects, classes: kind === 'timetable' ? classes : undefined };
  if (!(await confirmReplacement(content))) return { status: 'cancelled' };
  replaceSemester(content);
  return { status: 'done', message: kind === 'timetable' ? 'Timetable imported' : 'Subjects imported' };
}
