import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { AssistantScreen } from '@/features/ai/AssistantScreen';
import { parsePhotoTask } from '@/features/ai/starters';

export default function AssistantRoute() {
  const { start } = useLocalSearchParams();
  return <AssistantScreen start={parsePhotoTask(start)} />;
}
