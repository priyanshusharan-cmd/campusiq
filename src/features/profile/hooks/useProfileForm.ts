import { useState } from 'react';
import { toDateString } from '@/lib/schedule';
import { useAcademicStore, useProfileStore } from '@/stores';
import { suggestSemesterDates, toProfileValues, validateProfile, type ProfileErrors, type ProfileValues } from '../profileForm';
import { findSemesterDates } from '../semesters';

const today = () => toDateString(new Date());

function getInitialValues(): ProfileValues {
  const saved = toProfileValues(useProfileStore.getState().profile);
  return saved.semesterStartDate || saved.semesterEndDate ? saved : { ...saved, ...suggestSemesterDates(today(), saved.currentSemester) };
}

/** The profile being filled in. Errors appear after a check and clear field by field as they are fixed. */
export function useProfileForm() {
  const [initial] = useState(getInitialValues);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [hasOwnDates, setHasOwnDates] = useState(false);

  const change = (changes: Partial<ProfileValues>) => {
    if (changes.semesterStartDate !== undefined || changes.semesterEndDate !== undefined) setHasOwnDates(true);
    // Another semester has other dates: the ones it had before, or the usual ones. Dates the student typed stay.
    const { currentSemester } = changes;
    const dates = currentSemester === undefined || hasOwnDates ? null : (findSemesterDates(useAcademicStore.getState().semesters, currentSemester) ?? suggestSemesterDates(today(), currentSemester));
    const updates = { ...dates, ...changes };
    setValues((current) => ({ ...current, ...updates }));
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in updates))));
  };

  /** True when the profile can be saved. Otherwise the errors say what to fix. */
  const check = (): boolean => {
    const found = validateProfile(values, today());
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  return { initial, values, errors, change, check };
}
