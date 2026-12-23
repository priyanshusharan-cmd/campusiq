import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { readParam } from '@/features/create/routeParams';
import { SubjectFormScreen } from '@/features/subjects/SubjectFormScreen';
import { readSemester } from '@/features/subjects/subjectForm';
import { useProfileStore } from '@/stores';

export default function CreateSubjectRoute() {
  const params = useLocalSearchParams();
  const id = readParam(params, 'id');
  const currentSemester = useProfileStore((s) => s.profile?.currentSemester) || 1;
  return <SubjectFormScreen key={id ?? 'new'} id={id} semester={readSemester(readParam(params, 'targetSemester'), currentSemester)} />;
}
