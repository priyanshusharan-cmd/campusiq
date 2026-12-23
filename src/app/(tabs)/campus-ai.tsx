import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { AssistantScreen } from '@/features/ai/AssistantScreen';
import { parsePhotoTask } from '@/features/ai/starters';

export default function AssistantRoute() {
  const { start } = useLocalSearchParams();
  const router = useRouter();
  return <AssistantScreen start={parsePhotoTask(start)} onLeaveStart={() => router.setParams({ start: undefined })} />;
}
