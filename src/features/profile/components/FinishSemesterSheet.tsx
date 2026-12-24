import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Button, Sheet, showToast, Text } from '@/components/ui';
import { toDateString } from '@/lib/schedule';
import { useAcademicStore, useProfileStore, useSubjectsForSemester } from '@/stores';
import { suggestNextDates, validateSemesterDates, type ProfileErrors, type SemesterDates } from '../profileForm';
import { describeMissingResults, findSemesterDates, startSemester } from '../semesters';
import { SemesterDateFields } from './SemesterDateFields';

interface FinishSemesterSheetProps {
  visible: boolean;
  onClose: () => void;
  /** The semester to finish. */
  semester: number;
}

/** Moves on to the next semester. It asks for the new dates, because attendance is counted between them. */
export function FinishSemesterSheet({ visible, onClose, semester }: FinishSemesterSheetProps) {
  const router = useRouter();
  const next = semester + 1;
  const semesterEnd = useProfileStore((s) => s.profile?.semesterEndDate);
  const semesters = useAcademicStore((s) => s.semesters);
  const subjects = useSubjectsForSemester(semester);
  const [edited, setEdited] = useState<Partial<SemesterDates>>({});
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [resultsLater, setResultsLater] = useState(false);

  const results = semesters.find(({ number }) => number === semester);
  const missing = describeMissingResults(results, subjects);
  const dates = { ...(findSemesterDates(semesters, next) ?? suggestNextDates(toDateString(new Date()), next, semesterEnd)), ...edited };

  if (missing && !resultsLater) {
    return (
      <Sheet
        visible={visible}
        onClose={onClose}
        title={`Add Semester ${semester} Results?`}
        message={missing}
        footer={
          <>
            <Button
              label="Add Results"
              block
              onPress={() => {
                onClose();
                router.push({ pathname: '/semester-sgpa', params: { semNumber: String(semester) } });
              }}
            />
            <Button label="They're Not Out Yet" variant="secondary" block onPress={() => setResultsLater(true)} />
          </>
        }
      >
        <Text tone="secondary">You can also add them later, in Grades.</Text>
      </Sheet>
    );
  }

  const finish = () => {
    const found = validateSemesterDates(dates);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const undo = startSemester(next, dates);
    onClose();
    showToast(`Semester ${next} started`, { label: 'Undo', onPress: undo });
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={`Start Semester ${next}`}
      message={missing ? `Semester ${semester} stays saved. Add its results in Grades when they are out.` : `Semester ${semester} stays saved in Grades with an SGPA of ${(results?.sgpa ?? 0).toFixed(2)}.`}
      footer={<Button label={`Start Semester ${next}`} block onPress={finish} />}
    >
      <SemesterDateFields values={dates} errors={errors} onChange={(changes) => setEdited((current) => ({ ...current, ...changes }))} />
      <Text variant="small" tone="secondary">
        These are the usual dates. Change them if your college&apos;s are different.
      </Text>
    </Sheet>
  );
}
