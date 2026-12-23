import { format, parseISO } from 'date-fns';
import { formatDate } from '@/lib/dateUtils';
import type { ChatMessage } from '../messages';

/** A message as it is kept. Photos are left out, because a few of them would fill the storage of a browser. */
export type SavedMessage = Pick<ChatMessage, 'id' | 'role' | 'content' | 'provider' | 'notice' | 'proposal' | 'failed' | 'hadPhoto'>;

export interface SavedChat {
  id: string;
  title: string;
  /** ISO time of the last message. */
  updatedAt: string;
  messages: SavedMessage[];
}

const MAX_CHATS = 50;
/** Characters of all chats together. Phones and browsers allow a few million for the whole app. */
const MAX_SIZE = 1_000_000;
const TITLE_LENGTH = 60;

function toSavedMessage({ id, role, content, provider, notice, proposal, failed, image, hadPhoto }: ChatMessage): SavedMessage {
  return { id, role, content, provider, notice, proposal, failed, hadPhoto: hadPhoto || image !== undefined || undefined };
}

/** The first question, cut at a word. */
export function getTitle(messages: readonly Pick<ChatMessage, 'role' | 'content'>[]): string {
  const question = messages.find(({ role }) => role === 'user')?.content.trim().replace(/\s+/g, ' ');
  if (!question) return 'Photo';
  if (question.length <= TITLE_LENGTH) return question;
  // One character more shows whether the last word is complete.
  const lastSpace = question.slice(0, TITLE_LENGTH + 1).lastIndexOf(' ');
  return `${question.slice(0, lastSpace > 0 ? lastSpace : TITLE_LENGTH)}…`;
}

/** The newest chats that fit. The one just written always does. */
export function limitChats(chats: readonly SavedChat[]): SavedChat[] {
  let size = 0;
  return chats.slice(0, MAX_CHATS).filter((chat, index) => {
    size += JSON.stringify(chat).length;
    return index === 0 || size <= MAX_SIZE;
  });
}

/** The chats with this one saved and moved to the top. Unchanged when it holds nothing new. */
export function putChat(chats: readonly SavedChat[], id: string, messages: readonly ChatMessage[], now: Date): readonly SavedChat[] {
  // An answer that is still being written is saved once it is complete.
  const saved = messages.filter(({ pending }) => !pending).map(toSavedMessage);
  const previous = chats.find((chat) => chat.id === id);
  if (saved.length === 0 || (previous && JSON.stringify(previous.messages) === JSON.stringify(saved))) return chats;
  const chat: SavedChat = { id, title: previous?.title ?? getTitle(saved), updatedAt: now.toISOString(), messages: saved };
  return limitChats([chat, ...chats.filter((other) => other.id !== id)]);
}

/** "Today, 3:22 PM" or "18 Dec, 9:05 AM". */
export const describeChatTime = (updatedAt: string): string => `${formatDate(updatedAt)}, ${format(parseISO(updatedAt), 'h:mm a')}`;
