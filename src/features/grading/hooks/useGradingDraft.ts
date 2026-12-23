import { useState } from 'react';
import { summarizeScorecard } from '@/lib/scorecardRows';
import type { PracticalGradingConfig, TheoryGradingConfig } from '@/stores/useSettingsStore';
import type { GradeScheme } from '@/types';
import { useAcademicStore, useActiveSubjects, useSettingsStore, useSubjectStore } from '@/stores';
import { findScaleProblems, toGradeScheme, toScaleRows, type ScaleRow } from '../gradeScale';
import { canSaveRules, getLabRules, getTheoryRules, toLabConfig, toTheoryConfig, type MarkingRules } from '../markingRules';
import { planRulesChange, type RulesChange } from '../schemeMigration';
import { useGradingSettings } from './useGradingSettings';

export type GradingSection = 'theory' | 'lab' | 'scale' | 'pass';

interface GradingDraft {
  theory: MarkingRules;
  lab: MarkingRules;
  scale: ScaleRow[];
  /** Undefined while the field is empty. */
  passMark: number | undefined;
}

interface GradingEditor {
  draft: GradingDraft;
  update: (changes: Partial<GradingDraft>) => void;
  hasChanges: boolean;
  /** The first section that cannot be saved yet. */
  problemSection: GradingSection | null;
  /** What saving would do to the marks already entered. Null while the rules do not add up. */
  change: RulesChange | null;
  /** Saves and returns a way to undo it. Call only while there is no problem. */
  save: () => () => void;
}

const isPassMark = (mark: number | undefined): mark is number => mark !== undefined && mark <= 100;

function findProblemSection({ theory, lab, scale, passMark }: GradingDraft): GradingSection | null {
  if (!canSaveRules(theory, false)) return 'theory';
  if (!canSaveRules(lab, true)) return 'lab';
  if (Object.keys(findScaleProblems(scale)).length > 0) return 'scale';
  return isPassMark(passMark) ? null : 'pass';
}

/** A changed pass mark also changes which saved courses count as backlogs. */
function refreshBacklogs(passMark: number) {
  const { semesters, updateSemester } = useAcademicStore.getState();
  for (const { id, sgpaSubjects } of semesters) {
    if (!sgpaSubjects?.length) continue;
    const { backlogCount, backlogCredits } = summarizeScorecard(sgpaSubjects, passMark);
    updateSemester(id, { backlogCount, backlogCredits });
  }
}

/** Holds all grading rules while they are edited. Nothing is saved until `save`. */
export function useGradingDraft(): GradingEditor {
  const settings = useGradingSettings();
  const subjects = useActiveSubjects();
  const scheme = useAcademicStore((s) => s.gradeScheme);
  const setGradeScheme = useAcademicStore((s) => s.setGradeScheme);
  const passingMarks = useSettingsStore((s) => s.passingMarks);
  const setPassingMarks = useSettingsStore((s) => s.setPassingMarks);
  const setTheoryConfig = useSettingsStore((s) => s.setTheoryConfig);
  const setPracticalConfig = useSettingsStore((s) => s.setPracticalConfig);
  const updateSubject = useSubjectStore((s) => s.updateSubject);

  const [initial] = useState<GradingDraft>(() => ({ theory: getTheoryRules(settings), lab: getLabRules(settings), scale: toScaleRows(scheme), passMark: passingMarks }));
  const [draft, setDraft] = useState(initial);

  const theoryConfig = toTheoryConfig(draft.theory);
  const labConfig = toLabConfig(draft.lab);
  const rulesAddUp = canSaveRules(draft.theory, false) && canSaveRules(draft.lab, true);
  const change = rulesAddUp ? planRulesChange({ subjects, before: settings, after: { ...theoryConfig, ...labConfig } }) : null;

  const store = (theory: TheoryGradingConfig, lab: PracticalGradingConfig, nextScheme: GradeScheme, passMark: number) => {
    setTheoryConfig(theory);
    setPracticalConfig(lab);
    setGradeScheme(nextScheme);
    setPassingMarks(passMark);
    refreshBacklogs(passMark);
  };
  const save = () => {
    store(theoryConfig, labConfig, toGradeScheme(draft.scale, scheme), draft.passMark ?? passingMarks);
    const changedIds = new Set(change?.updates.map(({ id }) => id));
    change?.updates.forEach(({ id, ...marks }) => updateSubject(id, marks));
    return () => {
      store(settings, settings, scheme, passingMarks);
      subjects.filter(({ id }) => changedIds.has(id)).forEach(({ id, components, targetMarks }) => updateSubject(id, { components, targetMarks }));
    };
  };

  return {
    draft,
    update: (changes) => setDraft((previous) => ({ ...previous, ...changes })),
    hasChanges: JSON.stringify(draft) !== JSON.stringify(initial),
    problemSection: findProblemSection(draft),
    change,
    save,
  };
}
