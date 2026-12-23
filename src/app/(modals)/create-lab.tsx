import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ClassFormScreen } from '@/features/classes/ClassFormScreen';

export default function CreateLabRoute() {
  return <ClassFormScreen route="lab" params={useLocalSearchParams()} />;
}
