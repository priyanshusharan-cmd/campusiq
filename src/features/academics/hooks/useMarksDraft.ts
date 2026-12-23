import { useState } from 'react';
import { useGradingSettings } from '@/features/grading/hooks/useGradingSettings';
import { getSubjectComponents } from '@/lib/gradingEngine';
import { useSubjectStore } from '@/stores';
import type { AssessmentComponent, Subject } from '@/types';
import { applyDraft, createDraft, findProblems, isSameDraft, type MarksDraft, type SubjectMarks, type TestDraft } from '../marksDraft';

export interface MarksEditor {
  components: AssessmentComponent[];
  draft: MarksDraft;
  setTest: (id: string, test: TestDraft) => void;
  /** The marks as they would be saved right now. */
  current: SubjectMarks;
  problems: Record<string, string>;
  hasChanges: boolean;
  /** Swaps the tests themselves, for example when the college's rules changed. */
  replaceTests: (marks: SubjectMarks) => void;
  /** Saves and returns a way to undo it. */
  save: () => () => void;
}

/** Holds a subject's marks while they are edited. Nothing is saved until `save`. */
export function useMarksDraft(subject: Subject): MarksEditor {
  const settings = useGradingSettings();
  const updateSubject = useSubjectStore((s) => s.updateSubject);
  const [initial] = useState<SubjectMarks>(() => ({ components: getSubjectComponents(subject, settings), targetMarks: subject.targetMarks ?? {} }));
  const [components, setComponents] = useState(initial.components);
  const [draft, setDraft] = useState(() => createDraft(initial));
  const current = applyDraft(components, draft);

  return {
    components,
    draft,
    setTest: (id, test) => setDraft((previous) => ({ ...previous, [id]: test })),
    current,
    problems: findProblems(components, draft),
    hasChanges: components !== initial.components || !isSameDraft(draft, createDraft(initial)),
    replaceTests: (marks) => {
      setComponents(marks.components);
      setDraft(createDraft(marks));
    },
    save: () => {
      updateSubject(subject.id, current);
      return () => updateSubject(subject.id, { components: subject.components, targetMarks: subject.targetMarks });
    },
  };
}
