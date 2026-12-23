import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ClassFormScreen } from '@/features/classes/ClassFormScreen';

export default function CreateExtraClassRoute() {
  return <ClassFormScreen route="extra-class" params={useLocalSearchParams()} />;
}
