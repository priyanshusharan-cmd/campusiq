import { isValid, parseISO } from 'date-fns';
import { DEFAULTS } from '@/constants';
import { getDayOfWeek, timeToMinutes } from '@/lib/schedule';
import { toSubjectType } from '@/lib/subjectData';
import type { ClassType, DayOfWeek, SubjectType } from '@/types';
import type { TransferKind } from './index';
import { FileProblem, isRow, readList, readNumber, readText, type Row } from './readFields';

export interface ImportedSubject {
  name: string;
  code: string;
  credits: number;
  type: SubjectType;
  faculty: string;
  /** Left out when the file has none, so the app picks one. */
  color?: string;
  icon?: string;
}

export interface ImportedClass {
  /** Position of the class's subject in `subjects`. */
  subjectIndex: number;
  dayOfWeek: DayOfWeek;
  /** Only for one-off extra classes. */
  date?: string;
  startTime: string;
  endTime: string;
  room: string;
  type: ClassType;
  color?: string;
}

export interface TransferFile {
  kind: TransferKind;
  /** The semester the file was exported from. Missing in files made by hand. */
  semester?: number;
  subjects: ImportedSubject[];
  classes: ImportedClass[];
}

type ParseResult = { ok: true; file: TransferFile } | { ok: false; problem: string };

/** The `type` written into each file. Files shared before the redesign use the same names. */
export const FILE_TYPES: Record<TransferKind, string> = { subjects: 'campusiq_subjects', timetable: 'campusiq_timetable' };

/** "elective" is in files from earlier versions. */
const FILE_SUBJECT_TYPES = ['theory', 'lab', 'elective'] as const;
const CLASS_TYPES: readonly ClassType[] = ['lecture', 'lab'];
const WEEKDAYS: readonly DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** Older timetables saved times as "9:00" or "09:00 AM". */
const TIME = /^(\d{1,2}):(\d{2})(?::\d{2})?(\s*[AP]M)?$/i;
const PRACTICAL_NAME = /\b(lab|laboratory|project|internship)\b/i;

/** Practical courses keep separate lab marks, so guess them from the name when nothing else says so. */
export const guessSubjectType = (name: string): SubjectType => (PRACTICAL_NAME.test(name) ? 'lab' : 'theory');

function readChoice<Choice extends string>(row: Row, field: string, where: string, choices: readonly Choice[], fallback: Choice): Choice {
  const text = readText(row, field, where);
  if (!text) return fallback;
  const choice = choices.find((option) => option === text);
  if (!choice) throw new FileProblem(`${where} has an unknown type, "${text}".`);
  return choice;
}

/** A colour the app cannot draw is not worth refusing a file for. */
function readColor(row: Row, where: string): string | undefined {
  const color = readText(row, 'color', where);
  return HEX_COLOR.test(color) ? color : undefined;
}

function readTime(row: Row, field: 'startTime' | 'endTime', where: string): string {
  const text = readText(row, field, where);
  const label = field === 'startTime' ? 'start time' : 'end time';
  if (!text) throw new FileProblem(`${where} has no ${label}.`);
  const [, hours, minutes, period] = text.match(TIME) ?? [];
  const isTime = hours !== undefined && Number(minutes) < 60 && (period ? Number(hours) >= 1 && Number(hours) <= 12 : Number(hours) < 24);
  if (!isTime) throw new FileProblem(`${where} has a ${label} that is not a time, "${text}".`);
  const total = timeToMinutes(period ? `${hours}:${minutes} ${period.trim()}` : `${hours}:${minutes}`);
  return [Math.floor(total / 60), total % 60].map((part) => String(part).padStart(2, '0')).join(':');
}

function readDate(row: Row, where: string): string | undefined {
  const date = readText(row, 'date', where);
  if (!date) return undefined;
  if (!DATE.test(date) || !isValid(parseISO(date))) throw new FileProblem(`${where} has a date that does not exist, "${date}".`);
  return date;
}

function readDay(row: Row, where: string): DayOfWeek {
  const value = readNumber(row, 'dayOfWeek', where);
  const day = WEEKDAYS.find((option) => option === value);
  if (day === undefined) throw new FileProblem(`${where} has no valid day of the week.`);
  return day;
}

function readSubject(row: Row, index: number): ImportedSubject {
  const where = `Subject ${index + 1}`;
  const name = readText(row, 'name', where);
  if (!name) throw new FileProblem(`${where} has no name.`);
  const credits = readNumber(row, 'credits', where) ?? DEFAULTS.creditsPerSubject;
  if (credits < 0 || credits > DEFAULTS.maxCreditsPerSemester) throw new FileProblem(`${where} (${name}) has ${credits} credits, which is not possible.`);
  return {
    name,
    credits,
    code: readText(row, 'code', where),
    faculty: readText(row, 'faculty', where),
    type: toSubjectType(readChoice(row, 'type', where, FILE_SUBJECT_TYPES, guessSubjectType(name))),
    color: readColor(row, where),
    icon: readText(row, 'icon', where) || undefined,
  };
}

/** Where each subject id in the file sits in its list. Ids only have a meaning inside one file. */
function indexSubjectIds(rows: readonly Row[]): Map<string, number> {
  const indexes = new Map<string, number>();
  rows.forEach((row, index) => {
    const id = readText(row, 'id', `Subject ${index + 1}`);
    if (!id) throw new FileProblem(`Subject ${index + 1} has no id, so its classes cannot be matched.`);
    if (indexes.has(id)) throw new FileProblem(`Subject ${index + 1} has the same id as another subject.`);
    indexes.set(id, index);
  });
  return indexes;
}

function readClass(row: Row, index: number, subjectIndexes: Map<string, number>): ImportedClass {
  const where = `Class ${index + 1}`;
  const subjectIndex = subjectIndexes.get(readText(row, 'subjectId', where));
  if (subjectIndex === undefined) throw new FileProblem(`${where} belongs to a subject that is not in the file.`);
  const date = readDate(row, where);
  const startTime = readTime(row, 'startTime', where);
  const endTime = readTime(row, 'endTime', where);
  if (startTime === endTime) throw new FileProblem(`${where} starts and ends at the same time.`);
  return {
    subjectIndex,
    date,
    startTime,
    endTime,
    dayOfWeek: date ? getDayOfWeek(date) : readDay(row, where),
    room: readText(row, 'room', where),
    type: readChoice(row, 'type', where, CLASS_TYPES, 'lecture'),
    color: readColor(row, where),
  };
}

const parseJson = (text: string): unknown => {
  try {
    // Some editors put an invisible byte order mark first, which JSON does not allow.
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return undefined;
  }
};

function readFile(content: unknown): TransferFile {
  const kind = isRow(content) ? (['subjects', 'timetable'] as const).find((option) => FILE_TYPES[option] === content.type) : undefined;
  if (!isRow(content) || !kind) throw new FileProblem('It was not exported from CampusIQ. Choose the .json file you got from Share my timetable or Export subjects.');

  const subjectRows = readList(content, 'subjects', 'Subject');
  if (subjectRows.length === 0) throw new FileProblem('It has no subjects in it.');
  const semester = readNumber(content, 'semester', 'The file');
  const subjects = subjectRows.map(readSubject);
  if (kind === 'subjects') return { kind, semester, subjects, classes: [] };

  const subjectIndexes = indexSubjectIds(subjectRows);
  return { kind, semester, subjects, classes: readList(content, 'entries', 'Class').map((row, index) => readClass(row, index, subjectIndexes)) };
}

/** Checks a whole file before any of it is used. The first thing wrong is described in one sentence. */
export function parseTransferFile(text: string): ParseResult {
  try {
    return { ok: true, file: readFile(parseJson(text)) };
  } catch (error) {
    if (error instanceof FileProblem) return { ok: false, problem: error.message };
    throw error;
  }
}
