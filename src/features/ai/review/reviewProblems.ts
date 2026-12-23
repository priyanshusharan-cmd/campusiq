import { formatTime } from '@/lib/dateUtils';
import { actionCount, classReviewIssues, planAcademicActions, type AcademicActionDraft, type ActionSnapshot } from '../services/actionDraft';
import { REVIEW_SECTIONS } from './reviewSections';
import type { SectionKey } from './reviewFields';

export interface ReviewOptions {
  semester: number;
  /** Replace the semester's weekly classes with the ones in the proposal. */
  replaceWeekly: boolean;
  /** Replace its one-off classes too. */
  replaceDated: boolean;
}

export interface RowProblem {
  section: SectionKey;
  index: number;
  /** All that is wrong with the row. */
  message: string;
  /** The first problem in a few words, for the row itself. */
  short: string;
}

/** Checks one row alone with the rules used for saving, so its message is about that row. */
function checkRow(draft: AcademicActionDraft, section: SectionKey, index: number, saved: ActionSnapshot, semester: number): string | undefined {
  const empty: AcademicActionDraft = { message: '', semester, subjects: [], classes: [], results: [], changes: [], attendanceRanges: [], assignments: [], exams: [], attendance: [], reportedSgpa: null, reportedCredits: null };
  // Other rows may belong to a new subject that still has a problem of its own.
  const subjects = section === 'subjects' ? [] : draft.subjects.filter(({ name }) => name).map((subject) => ({ ...subject, type: subject.type || ('theory' as const) }));
  let id = 0;
  try {
    planAcademicActions({ ...empty, subjects, [section]: [draft[section][index]] }, saved, semester, () => `check-${++id}`);
    return undefined;
  } catch (error) {
    return error instanceof Error ? error.message : 'Check this row.';
  }
}

/** The rules speak in stored 24-hour times. Everywhere else the student sees 12-hour ones. */
export const toReadable = (message: string) => message.replace(/\b\d{2}:\d{2}\b/g, (time) => formatTime(time)).replace(/(M)–(\d)/g, '$1 to $2').replace('Theory Only or Theory + Practical', 'Theory or With lab');

const SHORT_PROBLEMS: readonly (readonly [pattern: RegExp, short: string])[] = [
  [/^Overlaps saved class: (.+) \d{2}:\d{2}–/, 'clashes with $1'],
  [/^Overlaps proposed class \d+: (.+)\.$/, 'clashes with $1'],
  [/^Time is outside/, 'check AM or PM'],
  [/^Choose an existing subject/, 'choose a subject'],
  [/^Choose a weekday/, 'choose a day'],
  [/^Choose when this class/, 'choose the times'],
  [/^Choose Theory Only/, 'say if it has a lab'],
  [/^The selected subject .*no longer exists/, 'choose which subject you mean'],
  [/^The selected .*no longer exists/, 'not in your data any more'],
  [/^Enter credits/, 'add its credits'],
  [/^Enter valid marks/, 'check the marks'],
  [/^Enter a grade point/, 'add marks or a grade point'],
];

function shortenProblem(message: string): string {
  const [pattern, short] = SHORT_PROBLEMS.find(([candidate]) => candidate.test(message)) ?? [];
  // A rule without short words speaks for itself.
  return pattern && short ? short.replace('$1', pattern.exec(message)?.[1] ?? '') : toReadable(message);
}

/** Asked separately, once for all classes with the same label. */
const LAB_QUESTION = /^Confirm whether/;

const CLASHES_WITH_SAVED = /Overlaps saved class/;

/** How many new classes sit on top of classes that are already in the timetable. */
export const countClashes = (problems: readonly RowProblem[]) => problems.filter(({ message }) => CLASHES_WITH_SAVED.test(message)).length;

/** Attendance can point at classes that are only being added now, so it is checked with the whole proposal instead. */
const CHECKED_ALONE: readonly SectionKey[] = ['changes', 'subjects', 'results', 'assignments', 'exams'];

/** Every row that needs a look, in the order it is shown. */
export function findProblems(draft: AcademicActionDraft, saved: ActionSnapshot, { semester, replaceWeekly, replaceDated }: ReviewOptions): RowProblem[] {
  const classIssues = classReviewIssues(draft, saved, semester, replaceWeekly, replaceDated);
  return REVIEW_SECTIONS.flatMap(({ key }): RowProblem[] => {
    if (key === 'classes') {
      return classIssues.flatMap((all, index) => {
        // Labs of different batches overlap until the student chooses a batch, which is asked once.
        const issues = all.filter((issue) => !LAB_QUESTION.test(issue) && !(draft.classes[index].batch && /^Overlaps proposed/.test(issue)));
        return issues.length > 0 ? [{ section: key, index, message: toReadable(issues.join(' ')), short: shortenProblem(issues[0]) }] : [];
      });
    }
    if (!CHECKED_ALONE.includes(key)) return [];
    return draft[key].flatMap((_row, index) => {
      const message = checkRow(draft, key, index, saved, semester);
      return message ? [{ section: key, index, message: toReadable(message), short: shortenProblem(message) }] : [];
    });
  });
}

/** Settings, the profile and holidays are the same in every semester. */
export function dependsOnSemester(draft: AcademicActionDraft): boolean {
  const general = draft.changes.filter(({ target }) => target === 'settings' || target === 'profile' || target === 'calendar');
  return actionCount(draft) > general.length;
}

/** The batches of classes that run at the same time, while the student has not said which one is theirs. */
export function getOpenBatches({ classes }: AcademicActionDraft): string[] {
  return [...new Set(classes.map(({ batch }) => batch ?? '').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}

export interface LabMatch {
  /** The lab as printed in the photo, such as "OOM LAB". */
  label: string;
  subject: string;
  count: number;
}

/** Labs the assistant matched to a course. The student confirms each match once, not once per class. */
export function getOpenLabMatches(draft: AcademicActionDraft): LabMatch[] {
  const matches = new Map<string, LabMatch>();
  for (const { mappedFrom, mappingConfirmed, subject } of draft.classes) {
    if (!mappedFrom || mappingConfirmed) continue;
    const key = `${mappedFrom}|${subject}`;
    matches.set(key, { label: mappedFrom, subject, count: (matches.get(key)?.count ?? 0) + 1 });
  }
  return [...matches.values()];
}

export function confirmLabMatch(draft: AcademicActionDraft, { label, subject }: LabMatch): AcademicActionDraft {
  return { ...draft, classes: draft.classes.map((entry) => (entry.mappedFrom === label && entry.subject === subject ? { ...entry, mappingConfirmed: true } : entry)) };
}
