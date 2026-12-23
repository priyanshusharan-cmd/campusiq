import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { AssignmentFormScreen } from '@/features/assignments/AssignmentFormScreen';
import { readParam } from '@/features/create/routeParams';

export default function CreateAssignmentRoute() {
  return <AssignmentFormScreen id={readParam(useLocalSearchParams(), 'id')} />;
}
