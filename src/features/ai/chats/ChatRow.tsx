import React from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton, ListRow, showToast } from '@/components/ui';
import { spacing } from '@/theme';
import { useChatStore } from './chatStore';
import { describeChatTime, type SavedChat } from './savedChat';

/** One past chat: tap it to continue, or delete it. */
export function ChatRow({ chat, onOpen }: { chat: SavedChat; onOpen: () => void }) {
  const remove = () => {
    const { chats, removeChat, setChats } = useChatStore.getState();
    removeChat(chat.id);
    showToast('Chat deleted', { label: 'Undo', onPress: () => setChats(chats) });
  };
  return (
    <View style={styles.row}>
      <View style={styles.main}>
        <ListRow title={chat.title} subtitle={describeChatTime(chat.updatedAt)} trailing={<View />} accessibilityHint="Continues this chat" onPress={onOpen} />
      </View>
      <IconButton icon="trash-outline" label={`Delete the chat ${chat.title}`} onPress={remove} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing.sm },
  main: { flex: 1, minWidth: 0 },
});
