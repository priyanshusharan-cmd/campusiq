import { DAY_SHORT_NAMES, getExamTypeLabel, type ExamType } from '@/types';
import type { AcademicActionDraft, ActionChange } from '../services/actionDraft';

export type SectionKey = 'subjects' | 'classes' | 'results' | 'assignments' | 'exams' | 'attendance' | 'attendanceRanges' | 'changes';
export type ReviewRow = AcademicActionDraft[SectionKey][number];

export interface Choice {
  value: string;
  label: string;
}

interface FieldBase {
  key: string;
  label: string;
}

/** How a value is edited. Every kind reads and writes text; `NUMBER_KEYS` are stored as numbers. */
export type ReviewField = FieldBase &
  (
    | { kind: 'text' | 'longText' | 'color' | 'icon' }
    | { kind: 'date' | 'time'; optional?: boolean }
    /** A subject by name. `all` adds a choice for every subject. */
    | { kind: 'subject'; all?: string }
    /** A saved subject by id, for a change whose subject was not recognised. */
    | { kind: 'savedSubject' }
    | { kind: 'number'; min?: number; max?: number; decimals?: number }
    | { kind: 'choice'; choices: readonly Choice[] }
  );

const DAYS: readonly Choice[] = DAY_SHORT_NAMES.map((label, day) => ({ value: String(day), label }));
const EXAM_TYPES: readonly ExamType[] = ['midsem', 'endsem', 'quiz', 'viva', 'practical', 'assignment'];

const CLASS_TYPES: readonly Choice[] = [
  { value: 'lecture', label: 'Lecture' },
  { value: 'lab', label: 'Lab' },
];
const SUBJECT_TYPES: readonly Choice[] = [
  { value: 'theory', label: 'Theory' },
  { value: 'lab', label: 'With lab' },
];
const PRIORITIES: readonly Choice[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];
const EXAM_TYPE_CHOICES: readonly Choice[] = EXAM_TYPES.map((value) => ({ value, label: getExamTypeLabel(value) }));
const ATTENDANCE: readonly Choice[] = [
  { value: 'present', label: 'Attended' },
  { value: 'absent', label: 'Missed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'holiday', label: 'Holiday' },
];

type FieldList = readonly ReviewField[];

export const SECTION_FIELDS: Record<Exclude<SectionKey, 'changes'>, FieldList> = {
  subjects: [
    { key: 'name', label: 'Name', kind: 'text' },
    { key: 'type', label: 'Type', kind: 'choice', choices: SUBJECT_TYPES },
    { key: 'credits', label: 'Credits', kind: 'number', max: 30, decimals: 1 },
    { key: 'code', label: 'Code', kind: 'text' },
    { key: 'faculty', label: 'Teacher', kind: 'text' },
    { key: 'description', label: 'Description', kind: 'longText' },
    { key: 'color', label: 'Colour', kind: 'color' },
    { key: 'icon', label: 'Icon', kind: 'icon' },
  ],
  classes: [
    { key: 'subject', label: 'Subject', kind: 'subject' },
    { key: 'day', label: 'Day', kind: 'choice', choices: DAYS },
    { key: 'start', label: 'Starts', kind: 'time' },
    { key: 'end', label: 'Ends', kind: 'time' },
    { key: 'type', label: 'Type', kind: 'choice', choices: CLASS_TYPES },
    { key: 'room', label: 'Room', kind: 'text' },
    { key: 'date', label: 'Only on one date', kind: 'date', optional: true },
  ],
  results: [
    { key: 'subject', label: 'Subject', kind: 'text' },
    { key: 'code', label: 'Code', kind: 'text' },
    { key: 'credits', label: 'Credits', kind: 'number', max: 30, decimals: 1 },
    { key: 'marks', label: 'Marks', kind: 'number', decimals: 2 },
    { key: 'maxMarks', label: 'Out of', kind: 'number', decimals: 2 },
    { key: 'grade', label: 'Grade', kind: 'text' },
    { key: 'gradePoint', label: 'Grade point', kind: 'number', max: 10, decimals: 2 },
  ],
  assignments: [
    { key: 'title', label: 'Title', kind: 'text' },
    { key: 'subject', label: 'Subject', kind: 'subject' },
    { key: 'date', label: 'Due', kind: 'date' },
    { key: 'priority', label: 'Priority', kind: 'choice', choices: PRIORITIES },
    { key: 'notes', label: 'Notes', kind: 'longText' },
  ],
  exams: [
    { key: 'subject', label: 'Subject', kind: 'subject' },
    { key: 'type', label: 'Type', kind: 'choice', choices: EXAM_TYPE_CHOICES },
    { key: 'date', label: 'Date', kind: 'date' },
    { key: 'start', label: 'Starts', kind: 'time', optional: true },
    { key: 'room', label: 'Room', kind: 'text' },
    { key: 'syllabus', label: 'Syllabus', kind: 'longText' },
    { key: 'notes', label: 'Notes', kind: 'longText' },
  ],
  attendance: [
    { key: 'subject', label: 'Subject', kind: 'subject' },
    { key: 'date', label: 'Date', kind: 'date' },
    { key: 'start', label: 'Class starts', kind: 'time', optional: true },
    { key: 'status', label: 'Mark as', kind: 'choice', choices: ATTENDANCE },
    { key: 'note', label: 'Note', kind: 'longText' },
  ],
  attendanceRanges: [
    { key: 'subject', label: 'Subject', kind: 'subject', all: 'All subjects' },
    { key: 'from', label: 'From', kind: 'date' },
    { key: 'to', label: 'Until', kind: 'date' },
    { key: 'day', label: 'Day', kind: 'choice', choices: [{ value: '', label: 'Every day' }, ...DAYS] },
    { key: 'start', label: 'Only classes starting at', kind: 'time', optional: true },
    { key: 'status', label: 'Mark as', kind: 'choice', choices: [...ATTENDANCE, { value: 'unmarked', label: 'Not marked' }] },
  ],
};

const CHANGE_TYPES: Partial<Record<ActionChange['target'], readonly Choice[]>> = {
  class: CLASS_TYPES,
  subject: SUBJECT_TYPES,
  exam: EXAM_TYPE_CHOICES,
  calendar: [
    { value: 'holiday', label: 'Holiday' },
    { value: 'exam', label: 'Exam day' },
  ],
};

const value = (label: string, field: { kind: 'text' | 'longText' | 'date' | 'time' | 'color' | 'icon' }): ReviewField => ({ key: 'value', label, ...field });
const numberValue = (label: string, max: number, decimals = 0, min = 0): ReviewField => ({ key: 'value', label, kind: 'number', min, max, decimals });
const choiceValue = (label: string, choices: readonly Choice[]): ReviewField => ({ key: 'value', label, kind: 'choice', choices });

/** The single field a change to a saved item sets, by the name the assistant uses for it. */
const CHANGE_FIELDS: Record<string, ReviewField> = {
  dayOfWeek: choiceValue('Day', DAYS),
  date: value('Date', { kind: 'date' }),
  startTime: value('Starts', { kind: 'time' }),
  endTime: value('Ends', { kind: 'time' }),
  room: value('Room', { kind: 'text' }),
  name: value('Name', { kind: 'text' }),
  code: value('Code', { kind: 'text' }),
  shortName: value('Short name', { kind: 'text' }),
  faculty: value('Teacher', { kind: 'text' }),
  description: value('Description', { kind: 'longText' }),
  icon: value('Icon', { kind: 'icon' }),
  color: value('Colour', { kind: 'color' }),
  credits: numberValue('Credits', 30, 1),
  attendanceTarget: numberValue('Attendance target', 100, 0, 1),
  title: value('Title', { kind: 'text' }),
  dueDate: value('Due', { kind: 'date' }),
  notes: value('Notes', { kind: 'longText' }),
  priority: choiceValue('Priority', PRIORITIES),
  status: choiceValue('Status', [
    { value: 'pending', label: 'To do' },
    { value: 'completed', label: 'Done' },
  ]),
  syllabus: value('Syllabus', { kind: 'longText' }),
  enrollmentNumber: value('Roll number', { kind: 'text' }),
  college: value('College', { kind: 'text' }),
  branch: value('Branch', { kind: 'text' }),
  section: value('Section', { kind: 'text' }),
  academicYear: value('Academic year', { kind: 'text' }),
  currentSemester: numberValue('Current semester', 20, 0, 1),
  semesterStartDate: value('Classes start', { kind: 'date' }),
  semesterEndDate: value('Classes end', { kind: 'date' }),
  totalSemesters: numberValue('Semesters in the course', 20, 0, 1),
  totalCredits: numberValue('Credits in the course', 1000),
  theme: choiceValue('Theme', [
    { value: 'system', label: 'Automatic' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ]),
  accentColor: value('Accent colour', { kind: 'color' }),
  weekStartsOn: choiceValue('Week starts on', [
    { value: '0', label: 'Monday' },
    { value: '1', label: 'Sunday' },
  ]),
  collegeStartTime: value('College day starts', { kind: 'time' }),
  collegeEndTime: value('College day ends', { kind: 'time' }),
  hapticFeedback: choiceValue('Vibration', [
    { value: 'true', label: 'On' },
    { value: 'false', label: 'Off' },
  ]),
  targetCGPA: numberValue('Target CGPA', 10, 2),
  targetSemester: numberValue('Reach it by semester', 20, 0, 1),
  goalMotivation: value('Why this goal', { kind: 'longText' }),
};

export function getChangeField({ target, field }: ActionChange): ReviewField {
  const types = field === 'type' ? CHANGE_TYPES[target] : undefined;
  return types ? choiceValue(target === 'calendar' ? 'Mark as' : 'Type', types) : (CHANGE_FIELDS[field] ?? value(field, { kind: 'text' }));
}

/** Stored as numbers, or null when empty. Changes to saved items keep every value as text. */
const NUMBER_KEYS = new Set(['credits', 'day', 'marks', 'maxMarks', 'gradePoint']);

type FieldValues = Record<string, string>;

export function readValues(row: object, fields: readonly ReviewField[]): FieldValues {
  return Object.fromEntries(fields.map(({ key }) => [key, String(Reflect.get(row, key) ?? '')]));
}

export function toStoredValues(values: FieldValues): Record<string, string | number | null> {
  return Object.fromEntries(Object.entries(values).map(([key, text]) => [key, NUMBER_KEYS.has(key) ? (text.trim() === '' ? null : Number(text)) : text]));
}
