import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { AssistantScreen } from '@/features/ai/AssistantScreen';

export default function AssistantRoute() {
  const { chat } = useLocalSearchParams();
  const router = useRouter();
  // The address only says which chat to open. After that, the tab keeps its own state.
  const forgetChat = useCallback(() => router.setParams({ chat: undefined }), [router]);
  return <AssistantScreen openChatId={typeof chat === 'string' && chat ? chat : undefined} onChatOpened={forgetChat} />;
}
