import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { readParam } from '@/features/create/routeParams';
import { ImportSubjectsScreen } from '@/features/subjects/ImportSubjectsScreen';
import { readSemester } from '@/features/subjects/subjectForm';
import { useProfileStore } from '@/stores';

export default function ImportSubjectsRoute() {
  const currentSemester = useProfileStore((s) => s.profile?.currentSemester) || 1;
  const semester = readSemester(readParam(useLocalSearchParams(), 'targetSemester'), currentSemester);
  return <ImportSubjectsScreen key={semester} semester={semester} />;
}
