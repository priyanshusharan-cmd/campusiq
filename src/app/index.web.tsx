import { Redirect } from 'expo-router';
import React, { useEffect } from 'react';
import { restoreAvatar } from '@/features/profile/avatar/avatar';
import { loadDemoData } from '@/platform/demoData.web';
import { useProfileStore, useSettingsStore, useSubjectStore } from '@/stores';

const wantsDemo = () => new URLSearchParams(window.location.search).get('demo') === '1';

/** Decides where the app opens. `/?demo=1` loads sample data when nothing is saved yet. */
export default function Index() {
  const onboarded = useSettingsStore((s) => s.onboardingCompleted);
  const hasProfile = useProfileStore((s) => s.profile !== null);
  const hasSubjects = useSubjectStore((s) => s.subjects.length > 0);

  useEffect(() => {
    if (wantsDemo()) loadDemoData();
    void restoreAvatar();
  }, []);

  // Loading the sample data also completes the setup, which brings this back with somewhere to go.
  if (wantsDemo() && !onboarded && !hasProfile && !hasSubjects) return null;
  return <Redirect href={onboarded ? '/(tabs)' : '/(onboarding)/welcome'} />;
}
