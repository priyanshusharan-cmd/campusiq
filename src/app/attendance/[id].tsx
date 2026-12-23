import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { SubjectScreen } from '@/features/attendance/SubjectScreen';
import { readParam } from '@/features/create/routeParams';

/** Links may still carry `tab`. Both former tabs are now one page, which opens with what each one led with. */
export default function SubjectAttendanceRoute() {
  const id = readParam(useLocalSearchParams(), 'id') ?? '';
  return <SubjectScreen key={id} subjectId={id} />;
}
