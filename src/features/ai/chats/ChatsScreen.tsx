import { useRouter } from 'expo-router';
import React from 'react';
import { Button, EmptyState, RowGroup, Screen, Section } from '@/components/ui';
import { STORAGE_PLACE } from '@/features/settings/storagePlace';
import { confirmAction } from '@/utils/confirm';
import { ChatRow } from './ChatRow';
import { useChatStore } from './chatStore';

/** Every chat that is kept, newest first. */
export function ChatsScreen() {
  const router = useRouter();
  const chats = useChatStore((s) => s.chats);
  const setChats = useChatStore((s) => s.setChats);
  const openChat = (chat: string) => router.navigate({ pathname: '/campus-ai', params: { chat } });

  const removeAll = async () => {
    const confirmed = await confirmAction({ title: 'Delete All Chats?', message: "You can't undo this. Changes the assistant saved for you stay.", confirmLabel: 'Delete All', destructive: true });
    if (confirmed) setChats([]);
  };

  return (
    <Screen title="Past Chats">
      {chats.length > 0 ? (
        <>
          <Section footnote={`The last 50 chats are saved ${STORAGE_PLACE} only. Photos you sent are not kept.`}>
            <RowGroup>
              {chats.map((chat) => (
                <ChatRow key={chat.id} chat={chat} onOpen={() => openChat(chat.id)} />
              ))}
            </RowGroup>
          </Section>
          <Button label="Delete All Chats" icon="trash-outline" variant="danger" onPress={() => void removeAll()} />
        </>
      ) : (
        <EmptyState icon="chatbubble-ellipses-outline" title="No Chats Yet" message={`What you ask is saved ${STORAGE_PLACE}, so you can come back to it.`} action={{ label: 'Ask Something', onPress: () => router.navigate('/campus-ai') }} />
      )}
    </Screen>
  );
}
