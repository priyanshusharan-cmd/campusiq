import { Redirect } from 'expo-router';
import React, { useEffect } from 'react';
import { restoreAvatar } from '@/features/profile/avatar/avatar';
import { useSettingsStore } from '@/stores';

/** Decides where the app opens. Saved data is already loaded by the root layout. */
export default function Index() {
  const onboarded = useSettingsStore((s) => s.onboardingCompleted);

  useEffect(() => {
    void restoreAvatar();
  }, []);

  return <Redirect href={onboarded ? '/(tabs)' : '/(onboarding)/welcome'} />;
}
