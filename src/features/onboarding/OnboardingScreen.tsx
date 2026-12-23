import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { BackHandler } from 'react-native';
import { useProfileForm } from '@/features/profile/hooks/useProfileForm';
import { saveProfile } from '@/features/profile/semesters';
import { useProfileStore, useSettingsStore } from '@/stores';
import { SemesterStep } from './components/SemesterStep';
import { SubjectsStep } from './components/SubjectsStep';

/** First launch: the semester, then the quickest way to get a timetable in. */
export function OnboardingScreen() {
  const router = useRouter();
  const setOnboardingCompleted = useSettingsStore((s) => s.setOnboardingCompleted);
  const { values, errors, change, check } = useProfileForm();
  // Someone who closed the app on the last step does not have to start over.
  const [hasSemester, setHasSemester] = useState(() => Boolean(useProfileStore.getState().profile?.semesterStartDate));

  // Only while this screen is in front, so that the ones opened from it can go back as usual.
  useFocusEffect(useCallback(() => {
    if (!hasSemester) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setHasSemester(false);
      return true;
    });
    return () => subscription.remove();
  }, [hasSemester]));

  const finish = () => {
    setOnboardingCompleted(true);
    router.replace('/(tabs)');
  };
  const saveSemester = () => {
    if (!check()) return;
    saveProfile(values);
    setHasSemester(true);
  };

  return hasSemester ? (
    <SubjectsStep name={values.name} semester={values.currentSemester ?? 1} onOpen={router.push} onFinish={finish} onBack={() => setHasSemester(false)} />
  ) : (
    <SemesterStep values={values} errors={errors} onChange={change} onContinue={saveSemester} />
  );
}
