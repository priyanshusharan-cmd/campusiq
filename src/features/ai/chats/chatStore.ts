import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { zustandStorage } from '@/stores/storage';
import type { ChatMessage } from '../messages';
import { putChat, type SavedChat } from './savedChat';

interface ChatState {
  /** Newest first. */
  chats: readonly SavedChat[];
  saveChat: (id: string, messages: readonly ChatMessage[]) => void;
  removeChat: (id: string) => void;
  setChats: (chats: readonly SavedChat[]) => void;
}

/** Past chats with the assistant. They are only kept on this device, like everything else. */
export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      chats: [],
      saveChat: (id, messages) => set((state) => ({ chats: putChat(state.chats, id, messages, new Date()) })),
      removeChat: (id) => set((state) => ({ chats: state.chats.filter((chat) => chat.id !== id) })),
      setChats: (chats) => set({ chats }),
    }),
    { name: 'campusiq-chats', storage: createJSONStorage(() => zustandStorage), partialize: ({ chats }) => ({ chats }) },
  ),
);
