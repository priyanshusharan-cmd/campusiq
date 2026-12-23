import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { AssistantScreen } from '@/features/ai/AssistantScreen';
import { parsePhotoTask } from '@/features/ai/starters';

export default function AssistantRoute() {
  const { start, chat } = useLocalSearchParams();
  const router = useRouter();
  // The address only says how to begin. Once that is done, the tab keeps its own state.
  const clearRequest = useCallback(() => router.setParams({ start: undefined, chat: undefined }), [router]);
  return <AssistantScreen start={parsePhotoTask(start)} openChatId={typeof chat === 'string' && chat ? chat : undefined} onRequestDone={clearRequest} />;
}
