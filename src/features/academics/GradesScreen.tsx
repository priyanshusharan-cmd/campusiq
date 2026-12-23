import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Button, Screen, showToast } from '@/components/ui';
import { AllSemesters } from './components/AllSemesters';
import { SubjectPickerSheet } from './components/SubjectPickerSheet';
import { ThisSemester } from './components/ThisSemester';
import { useSemesterOutlook } from './hooks/useSemesterOutlook';
import { useTargetPlan } from './hooks/useTargetPlan';

export default function GradesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const outlook = useSemesterOutlook();
  const targetPlan = useTargetPlan(outlook);
  const [isPicking, setIsPicking] = useState(false);

  // The address decides what is shown, so a link works however the student got here. The two names are from earlier versions.
  const showThisSemester = () => router.setParams({ tab: 'goals' });
  const showAllSemesters = () => router.setParams({ tab: 'tracker' });

  if (params.tab === 'tracker') {
    return (
      <Screen title="All semesters" onBack={showThisSemester} width="page">
        <AllSemesters
          outlook={outlook}
          onPlan={(sgpa) => {
            targetPlan.setTarget(sgpa);
            showThisSemester();
            showToast(`Your plan now aims for ${sgpa.toFixed(1)}`);
          }}
        />
      </Screen>
    );
  }

  const openScorecard = () => router.push({ pathname: '/semester-sgpa', params: { semNumber: String(outlook.number) } });
  const mainAction = () => {
    if (outlook.isFinished) return <Button label="Edit results" size="sm" onPress={openScorecard} />;
    if (outlook.projection.basis === 'final') return <Button label="Save results" size="sm" onPress={openScorecard} />;
    return outlook.subjects.length > 0 ? <Button label="Add marks" size="sm" onPress={() => setIsPicking(true)} /> : null;
  };

  return (
    <Screen title="Grades" back={false} width="page" actions={mainAction()}>
      <ThisSemester outlook={outlook} targetPlan={targetPlan} onShowAll={showAllSemesters} />
      <SubjectPickerSheet
        visible={isPicking}
        onClose={() => setIsPicking(false)}
        subjects={outlook.needs}
        onPick={(id) => router.push({ pathname: '/subject-detail', params: { id } })}
      />
    </Screen>
  );
}
