import { cacheDirectory, EncodingType, writeAsStringAsync } from '@/platform/fileSystem';
import { isAvailableAsync, shareAsync } from '@/platform/sharing';
import { getActiveSubjects, useProfileStore, useTimetableStore } from '@/stores';
import { isOngoing } from '@/lib/schedule';
import { buildSubjectsFile, buildTimetableFile, getFileName } from './buildFile';
import type { TransferKind, TransferResult } from './index';

const NOTHING_TO_EXPORT: TransferResult = { status: 'failed', message: 'Add a subject first, then you can export it.' };

async function shareFile(kind: TransferKind, content: object): Promise<TransferResult> {
  const label = kind === 'timetable' ? 'Timetable' : 'Subjects';
  try {
    if (!(await isAvailableAsync())) return { status: 'failed', message: 'This device cannot share files.' };
    const uri = `${cacheDirectory}${getFileName(kind, useProfileStore.getState().profile)}`;
    await writeAsStringAsync(uri, JSON.stringify(content, null, 2), { encoding: EncodingType.UTF8 });
    await shareAsync(uri, { mimeType: 'application/json', dialogTitle: `Share ${label.toLowerCase()}` });
    return { status: 'done', message: `${label} file created` };
  } catch {
    return { status: 'failed', message: `Your ${label.toLowerCase()} could not be exported. Check that there is free storage, then try again.` };
  }
}

/** Shares this semester's subjects as a file others can import. */
export async function exportSubjects(): Promise<TransferResult> {
  const subjects = getActiveSubjects();
  if (subjects.length === 0) return NOTHING_TO_EXPORT;
  return shareFile('subjects', buildSubjectsFile(useProfileStore.getState().profile, subjects));
}

/** Shares this semester's subjects together with their classes. */
export async function exportTimetable(): Promise<TransferResult> {
  const subjects = getActiveSubjects();
  if (subjects.length === 0) return NOTHING_TO_EXPORT;
  const ids = new Set(subjects.map((subject) => subject.id));
  const entries = useTimetableStore.getState().entries.filter((entry) => ids.has(entry.subjectId) && isOngoing(entry));
  return shareFile('timetable', buildTimetableFile(useProfileStore.getState().profile, subjects, entries));
}
