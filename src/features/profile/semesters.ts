import { isScorecardComplete, mergeScorecardRows } from '@/lib/scorecardRows';
import { useAcademicStore, useProfileStore, useSubjectStore } from '@/stores';
import type { Semester, Subject } from '@/types';
import { toProfile, type ProfileValues, type SemesterDates } from './profileForm';

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** A semester that has results but no subjects gets its subjects from the scorecard. */
function addSubjectsFromScorecard(semester: Semester) {
  const semesterId = String(semester.number);
  const { subjects, addSubject } = useSubjectStore.getState();
  const existing = subjects.filter((subject) => subject.semesterId === semesterId);
  for (const row of semester.sgpaSubjects ?? []) {
    if (!row.name.trim() || existing.some((subject) => subject.id === row.id || sameName(subject.name, row.name))) continue;
    const credits = Number.parseFloat(row.credits);
    addSubject({ name: row.name, code: row.code, credits: Number.isNaN(credits) ? undefined : credits, semesterId });
  }
}

/** Only the profile knows the dates of the semester a student is leaving. Keeps them, in case they switch back. */
function keepCurrentDates() {
  const { profile } = useProfileStore.getState();
  const { semesters, updateSemester } = useAcademicStore.getState();
  const current = semesters.find((semester) => semester.number === profile?.currentSemester);
  if (current && profile?.semesterStartDate) updateSemester(current.id, { startDate: profile.semesterStartDate, endDate: profile.semesterEndDate });
}

/** Marks a semester as the current one in Grades, creating it when needed, and keeps its dates with it. */
function openSemester(number: number, { semesterStartDate: startDate, semesterEndDate: endDate }: SemesterDates) {
  const { semesters, addSemester, setCurrentSemester, updateSemester } = useAcademicStore.getState();
  const semester = semesters.find((item) => item.number === number) ?? addSemester({ name: `Semester ${number}`, number, isCurrent: true });
  setCurrentSemester(semester.id);
  updateSemester(semester.id, { startDate, endDate });
  addSubjectsFromScorecard(semester);
}

/** Saves the profile and moves the whole app to its semester. */
export function saveProfile(values: ProfileValues) {
  const { profile, setProfile, updateProfile } = useProfileStore.getState();
  const updates = toProfile(values);
  keepCurrentDates();
  if (profile) updateProfile(updates);
  else setProfile(updates);
  openSemester(updates.currentSemester ?? 1, values);
}

/** Moves the app to a semester. Returns how to go back to the one before. */
export function startSemester(number: number, dates: SemesterDates): () => void {
  const { profile } = useProfileStore.getState();
  const { semesters } = useAcademicStore.getState();
  const { subjects } = useSubjectStore.getState();
  keepCurrentDates();
  useProfileStore.getState().updateProfile({ currentSemester: number, ...dates });
  openSemester(number, dates);
  return () => {
    useProfileStore.setState({ profile });
    useAcademicStore.setState({ semesters });
    useSubjectStore.setState({ subjects });
  };
}

/** The dates a semester had when it was last the current one. */
export function findSemesterDates(semesters: readonly Semester[], number: number | undefined): SemesterDates | null {
  const semester = semesters.find((item) => item.number === number);
  return semester?.startDate && semester.endDate ? { semesterStartDate: semester.startDate, semesterEndDate: semester.endDate } : null;
}

const MAX_NAMES = 3;

function listNames(names: readonly string[]): string {
  const rest = names.length - MAX_NAMES;
  return rest > 0 ? `${names.slice(0, MAX_NAMES).join(', ')} and ${rest} more` : names.join(', ');
}

/** Why a semester can't be finished yet, or null when its results are complete. */
export function describeMissingResults(semester: Semester | undefined, subjects: readonly Subject[]): string | null {
  const rows = mergeScorecardRows(semester?.sgpaSubjects ?? [], [...subjects]);
  const missing = rows.filter((row) => !isScorecardComplete([row]));
  // A total saved without courses is a complete result too.
  const hasOnlyTotal = Boolean(semester?.sgpa) && !semester?.sgpaSubjects?.length;
  if (missing.length > 0 && !hasOnlyTotal) return `Add marks or a grade point for ${listNames(missing.map(({ name }) => name))}.`;
  return semester?.sgpa ? null : 'Add your results and save them first.';
}

interface CreditSummary {
  completed: number;
  registered: number;
  backlogs: number;
}

/** Credits and backlogs over every semester that has a result. */
export function summarizeCredits(semesters: readonly Semester[]): CreditSummary {
  return semesters
    .filter(({ sgpa }) => sgpa !== undefined && sgpa > 0)
    .reduce(
      (total, { totalCredits = 0, backlogCredits = 0, backlogCount = 0 }) => ({
        completed: total.completed + totalCredits - backlogCredits,
        registered: total.registered + totalCredits,
        backlogs: total.backlogs + backlogCount,
      }),
      { completed: 0, registered: 0, backlogs: 0 },
    );
}

export function describeCredits({ registered, backlogs }: CreditSummary): string {
  if (registered === 0) return 'Appears with your first results';
  const backlogText = backlogs === 0 ? 'no backlogs' : `${backlogs} ${backlogs === 1 ? 'backlog' : 'backlogs'}`;
  return `Of ${registered} registered, ${backlogText}`;
}
