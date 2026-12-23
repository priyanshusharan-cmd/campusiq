import { useShallow } from 'zustand/react/shallow';
import type { GradingSettings } from '@/lib/gradeUtils';
import { useSettingsStore } from '@/stores';

/** How the student's college counts marks, without the rest of the settings. */
export function useGradingSettings(): GradingSettings {
  return useSettingsStore(
    useShallow((s) => ({
      cieCount: s.cieCount,
      cieBestOf: s.cieBestOf,
      cieMaxMarks: s.cieMaxMarks,
      aatEnabled: s.aatEnabled,
      aatMaxMarks: s.aatMaxMarks,
      maxInternalMarks: s.maxInternalMarks,
      maxExternalMarks: s.maxExternalMarks,
      labCieCount: s.labCieCount,
      labCieBestOf: s.labCieBestOf,
      labCieMaxMarks: s.labCieMaxMarks,
      labAatEnabled: s.labAatEnabled,
      labAatMaxMarks: s.labAatMaxMarks,
      labComponentMarks: s.labComponentMarks,
      labMaxInternalMarks: s.labMaxInternalMarks,
      labMaxExternalMarks: s.labMaxExternalMarks,
    })),
  );
}
