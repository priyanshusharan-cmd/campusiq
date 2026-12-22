import { useEffect, useState } from 'react';
import { useAcademicStore, useAssignmentStore, useAttendanceStore, useExamStore, useProfileStore, useSettingsStore, useSubjectStore, useTimetableStore } from '@/stores';

const persistedStores = [useSettingsStore, useProfileStore, useSubjectStore, useAttendanceStore, useTimetableStore, useAssignmentStore, useExamStore, useAcademicStore];

const allHydrated = () => persistedStores.every((store) => store.persist.hasHydrated());

/** True once every store has loaded the student's saved data. */
export function useStoresHydrated(): boolean {
  const [hydrated, setHydrated] = useState(allHydrated);

  useEffect(() => {
    if (hydrated) return undefined;
    const check = () => setHydrated(allHydrated());
    const unsubscribe = persistedStores.map((store) => store.persist.onFinishHydration(check));
    // A store may have finished between the first render and this effect.
    check();
    return () => unsubscribe.forEach((stop) => stop());
  }, [hydrated]);

  return hydrated;
}
