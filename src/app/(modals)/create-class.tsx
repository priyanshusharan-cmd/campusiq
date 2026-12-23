import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ClassFormScreen } from '@/features/classes/ClassFormScreen';

export default function CreateClassRoute() {
  return <ClassFormScreen route="class" params={useLocalSearchParams()} />;
}
