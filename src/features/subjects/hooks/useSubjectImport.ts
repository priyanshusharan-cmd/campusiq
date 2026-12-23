import { useState } from 'react';
import { showToast } from '@/components/ui';
import { confirmReplacement, importFromFile, replaceSemester } from '@/features/transfer';
import { useRouter } from '@/platform/router';
import { useProfileStore, useSubjectsForSemester } from '@/stores';
import { findOwnBranch, isUsuallyTaken, toImportedSubjects } from '../presetImport';
import type { PresetBranch, PresetCollege, PresetCourse, PresetList } from '../presets';
import { countOf } from '@/lib/subjectData';

/** What has been picked so far. Each step needs the ones before it. */
interface Selection {
  college?: PresetCollege;
  branch?: PresetBranch;
  list?: PresetList;
}

/** Steps through college, branch, list and courses, then saves the result. */
export function useSubjectImport(semester: number) {
  const router = useRouter();
  const profileBranch = useProfileStore((s) => s.profile?.branch);
  const hasSubjects = useSubjectsForSemester(semester).length > 0;
  const [selection, setSelection] = useState<Selection>({});
  const [chosen, setChosen] = useState<ReadonlySet<PresetCourse>>(new Set());
  const [problem, setProblem] = useState<string | null>(null);
  const { college, branch, list } = selection;
  const lists = branch?.lists.filter((item) => item.semesters.includes(semester)) ?? [];

  const select = (next: Selection) => {
    setProblem(null);
    setSelection(next);
  };
  const pickList = (from: Selection, next: PresetList) => {
    select({ ...from, list: next });
    setChosen(new Set(next.courses.filter(isUsuallyTaken)));
  };
  const pickBranch = (next: PresetBranch) => {
    const fitting = next.lists.filter((item) => item.semesters.includes(semester));
    // Most semesters have one list, so there is nothing to choose.
    if (fitting.length === 1) pickList({ college, branch: next }, fitting[0]);
    else select({ college, branch: next });
  };

  const goBack = () => {
    if (list && lists.length > 1) select({ college, branch });
    else if (branch) select({ college });
    else if (college) select({});
    else router.back();
  };

  const toggle = (course: PresetCourse) => {
    const next = new Set(chosen);
    if (!next.delete(course)) next.add(course);
    setProblem(null);
    setChosen(next);
  };

  const importChosen = async () => {
    if (!list) return;
    const courses = list.courses.filter((course) => chosen.has(course));
    if (courses.length === 0) {
      setProblem('Tick at least one subject.');
      return;
    }
    const content = { semester, subjects: toImportedSubjects(courses) };
    // The list on screen already shows what is added. Only replacing something needs a question.
    if (hasSubjects && !(await confirmReplacement(content))) return;
    replaceSemester(content);
    showToast(`${countOf(courses.length, 'subject')} added`);
    router.back();
  };

  const importFile = async () => {
    setProblem(null);
    const result = await importFromFile({ semester });
    if (result.status === 'failed') setProblem(result.message);
    if (result.status !== 'done') return;
    showToast(result.message);
    router.back();
  };

  const addByHand = () => router.replace({ pathname: '/create-subject', params: { targetSemester: semester } });

  return {
    ...selection,
    lists,
    chosen,
    problem,
    profileBranch,
    ownBranch: college && findOwnBranch(profileBranch, college.branches),
    pickCollege: (next: PresetCollege) => select({ college: next }),
    pickBranch,
    pickList: (next: PresetList) => pickList({ college, branch }, next),
    toggle,
    goBack,
    importChosen,
    importFile,
    addByHand,
  };
}
