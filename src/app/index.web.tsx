import { Redirect } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { restoreAvatar } from '@/features/profile/avatar/avatar';
import { loadDemoData } from '@/platform/demoData.web';
import { useSettingsStore } from '@/stores';

/** Decides where the app opens. `/?demo=1` loads sample data when nothing is saved yet. */
export default function Index() {
  const onboarded = useSettingsStore((s) => s.onboardingCompleted);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('demo') === '1') loadDemoData();
    void restoreAvatar();
    setReady(true);
  }, []);

  if (!ready) return null;
  return <Redirect href={onboarded ? '/(tabs)' : '/(onboarding)/welcome'} />;
}
