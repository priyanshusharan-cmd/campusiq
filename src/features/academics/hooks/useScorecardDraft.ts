import { useState } from 'react';
import { useGradingSettings } from '@/features/grading/hooks/useGradingSettings';
import { useAcademicStore, useProfileStore, useSettingsStore, useSubjectsForSemester } from '@/stores';
import { applyEdits, fillFromMarks, findScorecardProblems, getReportedTotal, getSavedResult, mergeEdits, NO_RESULT, toSemesterUpdate, type ReportedTotal, type RowEdits, type ScorecardProblems } from '../scorecardDraft';
import { getScorecardRows, type ResultRow } from '@/lib/semesterResults';
import { getSubjectNeeds } from '../subjectNeeds';

interface ScorecardDraft {
  edits: RowEdits;
  /** Rows taken off the scorecard. */
  removed: string[];
  /** Subjects that stay off it although they belong to this semester. */
  hidden: string[];
  reported: ReportedTotal;
}

export interface ScorecardEditor {
  rows: ResultRow[];
  reported: ReportedTotal;
  setReported: (reported: ReportedTotal) => void;
  editRow: (id: string, changes: Partial<ResultRow>) => void;
  clearResults: () => void;
  /** Takes a row off this scorecard only. Returns a way to undo it. */
  removeRow: (id: string) => () => void;
  /** Subjects of this semester that are not on the scorecard. */
  hiddenCount: number;
  showHidden: () => void;
  /** Some results were filled in from marks the app already has. */
  isPrefilled: boolean;
  problems: ScorecardProblems;
  hasChanges: boolean;
  /** Saves and returns a way to undo it. */
  save: () => () => void;
}

/** Holds a semester's results while they are edited. Nothing is saved until `save`. */
export function useScorecardDraft(number: number): ScorecardEditor {
  const semester = useAcademicStore((s) => s.semesters.find((item) => item.number === number));
  const gradeEntries = useAcademicStore((s) => s.gradeEntries);
  const subjects = useSubjectsForSemester(number);
  const scheme = useAcademicStore((s) => s.gradeScheme);
  const settings = useGradingSettings();
  const passingMarks = useSettingsStore((s) => s.passingMarks);
  const currentSemester = useProfileStore((s) => s.profile?.currentSemester) || 1;

  const rowsWithout = (hiddenIds: string[]) => getScorecardRows(semester && { ...semester, hiddenSgpaSubjects: hiddenIds }, gradeEntries, subjects);
  const [initial] = useState<ScorecardDraft>(() => {
    const saved = { removed: [], hidden: semester?.hiddenSgpaSubjects ?? [], reported: getReportedTotal(semester) };
    // A total from the marksheet is more certain than one worked out here, so it is never replaced.
    const canFill = saved.reported.sgpa === undefined;
    return { ...saved, edits: canFill ? fillFromMarks(rowsWithout(saved.hidden), subjects.map((subject) => getSubjectNeeds(subject, scheme, settings)), scheme) : {} };
  });
  const [draft, setDraft] = useState(initial);
  const { edits, removed, hidden, reported } = draft;
  const rows = applyEdits(rowsWithout(hidden).filter((row) => !removed.includes(row.id)), edits);
  const subjectIds = new Set(subjects.map((subject) => subject.id));

  const save = () => {
    const { addSemester, updateSemester, removeEntriesBySemester, ...saved } = useAcademicStore.getState();
    const update = toSemesterUpdate(rows, reported, hidden.filter((id) => subjectIds.has(id)), passingMarks);
    if (!semester) {
      const added = addSemester({ name: `Semester ${number}`, number, isCurrent: number === currentSemester, ...update });
      return () => saved.removeSemester(added.id);
    }
    updateSemester(semester.id, update);
    // Grades saved one by one by older versions are rows now, and would otherwise win over them.
    removeEntriesBySemester(semester.id);
    return () => {
      updateSemester(semester.id, getSavedResult(semester));
      saved.loadGradeEntries(saved.gradeEntries);
    };
  };

  return {
    rows,
    reported,
    setReported: (next) => setDraft((previous) => ({ ...previous, reported: next })),
    editRow: (id, changes) => setDraft((previous) => ({ ...previous, edits: mergeEdits(previous.edits, { [id]: changes }) })),
    clearResults: () => setDraft((previous) => ({ ...previous, edits: mergeEdits(previous.edits, Object.fromEntries(rows.map(({ id }) => [id, NO_RESULT]))) })),
    removeRow: (id) => {
      setDraft((previous) => ({ ...previous, removed: [...previous.removed, id], hidden: [...previous.hidden, id] }));
      return () => setDraft((previous) => ({ ...previous, removed: previous.removed.filter((item) => item !== id), hidden: previous.hidden.filter((item) => item !== id) }));
    },
    hiddenCount: hidden.filter((id) => subjectIds.has(id)).length,
    showHidden: () => setDraft((previous) => ({ ...previous, removed: [], hidden: [] })),
    isPrefilled: Object.keys(initial.edits).length > 0,
    problems: findScorecardProblems(rows, reported),
    hasChanges: JSON.stringify(rows) !== JSON.stringify(applyEdits(rowsWithout(initial.hidden), initial.edits)) || JSON.stringify(reported) !== JSON.stringify(initial.reported),
    save,
  };
}
