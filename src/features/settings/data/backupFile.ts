import { FileProblem, isRow, type Row } from '@/features/transfer/readFields';
import { toHolidays } from '@/lib/schedule';
import { toSubjectType } from '@/lib/subjectData';
import { DEFAULT_GRADE_SCHEME, type Subject } from '@/types';
import type { SavedData } from './savedData';

export type Backup = Omit<SavedData, 'settings'> & {
  /** Of any version of the app. The settings store reads what it knows. */
  settings: Row;
  /** "YYYY-MM-DD", when the file says so. */
  exportedOn?: string;
};

type ParseResult = { ok: true; backup: Backup } | { ok: false; problem: string };

type Rule = 'text' | 'number' | 'day' | readonly string[];

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** What an item needs so that no screen fails on it. Everything else is optional in the app too. */
const RULES = {
  subject: { id: 'text', name: 'text', semesterId: 'text', credits: 'number' },
  class: { id: 'text', subjectId: 'text', dayOfWeek: 'number', startTime: 'text', endTime: 'text' },
  'attendance mark': { id: 'text', subjectId: 'text', date: 'day', status: ['present', 'absent', 'cancelled', 'holiday'] },
  assignment: { id: 'text', title: 'text' },
  exam: { id: 'text', subjectId: 'text', date: 'day', type: 'text' },
  semester: { id: 'text', number: 'number' },
  'subject result': { id: 'text', semesterId: 'text', subjectId: 'text', gradePoint: 'number' },
  chat: { id: 'text' },
} as const satisfies Record<string, Record<string, Rule>>;

function follows(value: unknown, rule: Rule): boolean {
  if (rule === 'number') return typeof value === 'number' && Number.isFinite(value);
  if (typeof value !== 'string') return false;
  if (rule === 'day') return DATE.test(value);
  return rule === 'text' ? value !== '' : rule.includes(value);
}

/** The items of a list. A list that is missing is empty, because earlier versions did not save all of them. */
function readItems<Item>(row: Row, field: string, name: keyof typeof RULES): Item[] {
  const list = row[field] ?? [];
  if (!Array.isArray(list)) throw new FileProblem(`Its list of ${name}s can't be read.`);
  list.forEach((item: unknown, index) => {
    const isComplete = isRow(item) && Object.entries(RULES[name]).every(([key, rule]) => follows(item[key], rule));
    if (!isComplete) throw new FileProblem(`${name.charAt(0).toUpperCase()}${name.slice(1)} ${index + 1} is incomplete.`);
  });
  // Every field the app relies on was checked above.
  return list as Item[];
}

const readRow = (row: Row, field: string): Row | null => (isRow(row[field]) ? row[field] : null);

function readBackup(file: unknown): Backup {
  if (isRow(file) && typeof file.type === 'string' && file.type.startsWith('campusiq_')) throw new FileProblem('It holds a shared timetable or list of subjects. Import it on that screen instead.');
  if (!isRow(file) || !Array.isArray(file.subjects) || !Array.isArray(file.timetable)) throw new FileProblem("It isn't a CampusIQ backup.");
  const academic = readRow(file, 'academic') ?? {};
  const scheme = readRow(academic, 'gradeScheme');
  const events = Object.entries(readRow(file, 'events') ?? {}).filter(([date]) => DATE.test(date));
  return {
    exportedOn: typeof file.exportedAt === 'string' ? file.exportedAt.slice(0, 10) : undefined,
    profile: readRow(file, 'profile') as SavedData['profile'],
    subjects: readItems<Subject>(file, 'subjects', 'subject').map((subject) => ({ ...subject, type: toSubjectType(subject.type) })),
    timetable: readItems(file, 'timetable', 'class'),
    events: toHolidays(Object.fromEntries(events)),
    attendance: readItems(file, 'attendance', 'attendance mark'),
    assignments: readItems(file, 'assignments', 'assignment'),
    exams: readItems(file, 'exams', 'exam'),
    academic: {
      semesters: readItems(academic, 'semesters', 'semester'),
      gradeEntries: readItems(academic, 'gradeEntries', 'subject result'),
      gradeScheme: scheme && Array.isArray(scheme.boundaries) ? (scheme as unknown as SavedData['academic']['gradeScheme']) : DEFAULT_GRADE_SCHEME,
    },
    settings: readRow(file, 'settings') ?? {},
    chats: readItems(file, 'chats', 'chat'),
  };
}

/** Checks all of a backup before any of it is used. */
export function parseBackup(text: string): ParseResult {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { ok: false, problem: "It isn't a CampusIQ backup, or it is damaged." };
  }
  try {
    return { ok: true, backup: readBackup(file) };
  } catch (error) {
    if (error instanceof FileProblem) return { ok: false, problem: error.message };
    throw error;
  }
}
