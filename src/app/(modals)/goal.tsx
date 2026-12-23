import { Redirect } from 'expo-router';
import React from 'react';

/** Kept for links from earlier versions. */
export default function GoalRoute() {
  return <Redirect href="/gpa?tab=goals" />;
}
