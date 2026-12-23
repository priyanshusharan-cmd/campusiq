import { useEffect } from 'react';
import { useAcademicStore, useProfileStore } from '@/stores';
import type { Semester } from '@/types';

interface CurrentSemester {
  number: number;
  /** Undefined for a moment, until its record has been created. */
  semester?: Semester;
}

/** The semester the student is in. Makes sure it has a record, because results and plans are saved there. */
export function useCurrentSemester(): CurrentSemester {
  const number = useProfileStore((s) => s.profile?.currentSemester) || 1;
  const hasProfile = useProfileStore((s) => s.profile !== null);
  const semester = useAcademicStore((s) => s.semesters.find((item) => item.number === number));
  const addSemester = useAcademicStore((s) => s.addSemester);
  const setCurrentSemester = useAcademicStore((s) => s.setCurrentSemester);

  useEffect(() => {
    // Without a profile the app is being set up, or everything has just been deleted.
    if (!hasProfile) return;
    if (!semester) addSemester({ name: `Semester ${number}`, number, isCurrent: true });
    else if (!semester.isCurrent) setCurrentSemester(semester.id);
  }, [addSemester, hasProfile, number, semester, setCurrentSemester]);

  return { number, semester };
}
