import { Redirect } from 'expo-router';
import React from 'react';

/** Kept for links from earlier versions. */
export default function SgpaEntryRoute() {
  return <Redirect href="/gpa?tab=tracker" />;
}
