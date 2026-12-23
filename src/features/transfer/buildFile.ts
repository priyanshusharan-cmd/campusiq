import type { Profile } from '@/stores';
import type { Subject, TimetableEntry } from '@/types';
import type { TransferKind } from './index';
import { FILE_TYPES } from './transferFile';

type FileOwner = Partial<Pick<Profile, 'college' | 'branch' | 'section' | 'currentSemester'>> | null;

const VERSION = '1.0';

const describeOwner = (owner: FileOwner) => ({ semester: owner?.currentSemester || 1, branch: owner?.branch, college: owner?.college });

const toSubjectRow = ({ name, code, credits, type, faculty, color, icon }: Subject) => ({ name, code, credits, type, faculty, color, icon });

const toClassRow = ({ subjectId, dayOfWeek, date, startTime, endTime, room, type, color }: TimetableEntry) => ({ subjectId, dayOfWeek, date, startTime, endTime, room, type, color });

export const buildSubjectsFile = (owner: FileOwner, subjects: readonly Subject[]) => ({
  type: FILE_TYPES.subjects,
  version: VERSION,
  ...describeOwner(owner),
  subjects: subjects.map(toSubjectRow),
});

export const buildTimetableFile = (owner: FileOwner, subjects: readonly Subject[], entries: readonly TimetableEntry[]) => ({
  type: FILE_TYPES.timetable,
  version: VERSION,
  ...describeOwner(owner),
  section: owner?.section,
  subjects: subjects.map((subject) => ({ id: subject.id, ...toSubjectRow(subject) })),
  entries: entries.map(toClassRow),
});

/** Keeps names safe for every file system. */
const toFilePart = (text: string | undefined, fallback: string) => text?.replace(/[^a-zA-Z0-9]/g, '') || fallback;

/** For example "timetable_sectionA_semester4_CSE_BMSCE.json". */
export function getFileName(kind: TransferKind, owner: FileOwner): string {
  const section = kind === 'timetable' ? [`section${toFilePart(owner?.section, 'A')}`] : [];
  const parts = [kind, ...section, `semester${owner?.currentSemester || 1}`, toFilePart(owner?.branch, 'Branch'), toFilePart(owner?.college, 'College')];
  return `${parts.join('_')}.json`;
}
