import { Redirect } from 'expo-router';
import React from 'react';

/** Kept for links from earlier versions. */
export default function GradingWizardRoute() {
  return <Redirect href="/grading-setup?section=scale" />;
}
