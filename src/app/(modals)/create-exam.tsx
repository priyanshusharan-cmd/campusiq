import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { readParam } from '@/features/create/routeParams';
import { ExamFormScreen } from '@/features/exams/ExamFormScreen';

export default function CreateExamRoute() {
  return <ExamFormScreen id={readParam(useLocalSearchParams(), 'id')} />;
}
