import { useMemo, useState } from 'react';
import { normalizeSubjectActions, type AcademicActionDraft } from '../services/actionDraft';
import { actionSnapshot, applyAcademicActions, previewAcademicActions } from '../services/applyAcademicActions';
import type { ReviewRow, SectionKey } from './reviewFields';
import { keepBatch } from '../timetable/importTimetable';
import { findProblems, getOpenBatches, getOpenLabMatches, type ReviewOptions } from './reviewProblems';

/** Links rows to saved subjects where that is clear. A proposal that can't be linked stays as it is, for the student to fix. */
function linkSubjects(draft: AcademicActionDraft, semester: number): AcademicActionDraft {
  try {
    return normalizeSubjectActions(draft, actionSnapshot(), semester);
  } catch {
    return draft;
  }
}

function preview(draft: AcademicActionDraft, { semester, replaceWeekly, replaceDated }: ReviewOptions) {
  try {
    const { summary, snapshotSignature } = previewAcademicActions(draft, semester, replaceWeekly, replaceDated);
    return { summary, snapshotSignature, blocker: null };
  } catch (error) {
    return { summary: [], snapshotSignature: '', blocker: error instanceof Error ? error.message : 'Check the changes.' };
  }
}

const NEW_ROWS: Pick<AcademicActionDraft, 'subjects' | 'classes'> = {
  subjects: [{ name: '', code: '', faculty: '', description: '', room: '', shortName: '', type: '', color: '', icon: '', credits: null }],
  classes: [{ subject: '', day: null, date: '', start: '', end: '', room: '', color: '', type: 'lecture' }],
};

/** Everything that belongs to a new subject follows when the subject gets another name. */
function renameSubject(draft: AcademicActionDraft, from: string, to: string): AcademicActionDraft {
  const rename = <Row extends { subject: string }>(rows: readonly Row[]) => rows.map((row) => (row.subject === from ? { ...row, subject: to } : row));
  return { ...draft, classes: rename(draft.classes), assignments: rename(draft.assignments), exams: rename(draft.exams), attendance: rename(draft.attendance), attendanceRanges: rename(draft.attendanceRanges) };
}

/** The proposal while the student checks it. Every edit is passed on, so nothing is lost by closing the review. */
export function useReview(initial: AcademicActionDraft, onChange: (draft: AcademicActionDraft) => void) {
  const [saved] = useState(actionSnapshot);
  const [semester, setSemester] = useState(initial.semester ?? saved.currentSemester);
  const [draft, setDraft] = useState(() => linkSubjects(initial, semester));
  const [replaceWeekly, setReplaceWeekly] = useState(false);
  const [replaceDated, setReplaceDated] = useState(false);

  const options = useMemo(() => ({ semester, replaceWeekly, replaceDated }), [semester, replaceWeekly, replaceDated]);
  const problems = useMemo(() => findProblems(draft, saved, options), [draft, options, saved]);
  const { summary, snapshotSignature, blocker } = useMemo(() => preview(draft, options), [draft, options]);

  const update = (next: AcademicActionDraft) => {
    setDraft(next);
    onChange(next);
  };

  return {
    draft,
    saved,
    options,
    problems,
    labMatches: getOpenLabMatches(draft),
    batches: getOpenBatches(draft),
    chooseBatch: (batch: string) => update({ ...draft, classes: keepBatch(draft.classes, batch) }),
    summary,
    /** Why the proposal can't be saved yet. */
    blocker,
    update,
    setReplaceWeekly,
    setReplaceDated,
    changeSemester: (next: number) => {
      setSemester(next);
      update({ ...draft, semester: next });
    },
    editRow: (section: SectionKey, index: number, values: Partial<ReviewRow>) => {
      const oldName = section === 'subjects' ? draft.subjects[index].name : '';
      const isRenamed = oldName !== '' && 'name' in values && !!values.name && values.name !== oldName;
      const current = isRenamed ? renameSubject(draft, oldName, String(values.name)) : draft;
      const edited = { ...current, [section]: current[section].map((row, i) => (i === index ? { ...row, ...values } : row)) };
      update(section === 'changes' ? linkSubjects(edited, semester) : edited);
    },
    removeRow: (section: SectionKey, index: number) => update({ ...draft, [section]: draft[section].filter((_row, i) => i !== index) }),
    addRow: (section: keyof typeof NEW_ROWS): number => {
      update({ ...draft, [section]: [...draft[section], ...NEW_ROWS[section]] });
      return draft[section].length;
    },
    /** Saves everything or nothing. Throws with a message to show. Returns what changed, in words. */
    save: () => applyAcademicActions(draft, semester, replaceWeekly, snapshotSignature, replaceDated),
  };
}

export type Review = ReturnType<typeof useReview>;
