import type { ChatPhoto } from './photos/chatPhoto';
import type { AcademicActionDraft } from './services/actionDraft';
import type { AIProvider } from './services/aiService';
import type { AIConversationTurn } from './services/conversation';

/** What the student sent. Kept on the answer so that it can be asked again. */
export interface Question {
  text: string;
  photo?: ChatPhoto;
  /** Whether the assistant may prepare changes to saved data. */
  changes: boolean;
}

/** Changes the assistant prepared. They stay a proposal until the student saves them. */
export interface Proposal {
  draft: AcademicActionDraft;
  isSaved: boolean;
}

export interface ChatMessage extends AIConversationTurn {
  id: string;
  image?: ChatPhoto;
  /** The photo itself is not kept with a past chat. */
  hadPhoto?: boolean;
  provider?: AIProvider;
  /** Why another provider answered. */
  notice?: string;
  /** What is happening while the answer is pending. */
  status?: string;
  proposal?: Proposal;
  /** On answers that failed or were stopped. */
  question?: Question;
}

export const PROVIDER_LABELS: Record<AIProvider, string> = {
  google: 'Gemma',
  claude: 'Claude',
  openai: 'ChatGPT',
  computer: 'Gemma on your computer',
  calculations: 'From your saved data',
};

/** The longest question the providers accept. */
export const MAX_QUESTION_LENGTH = 2000;

const PHOTO_ONLY = 'Describe this image and explain any academic tasks or deadlines it contains.';
const PHOTO_FOR_CHANGES = 'Add the subjects and weekly classes from this timetable to my app. Prepare changes for review; do not guess unclear details.';

/** A photo without words still needs an instruction. */
export function getQuestionText({ text, photo, changes }: Question): string {
  if (text.trim() || !photo) return text.trim();
  return changes ? PHOTO_FOR_CHANGES : PHOTO_ONLY;
}

/** The latest proposal, when it can still be corrected by a follow-up message. A new photo starts over. */
export function getOpenDraft(messages: readonly ChatMessage[], question: Question): AcademicActionDraft | undefined {
  const latest = messages.findLast((message) => message.proposal)?.proposal;
  return latest && !latest.isSaved && !question.photo ? latest.draft : undefined;
}

export function updateMessage(messages: readonly ChatMessage[], id: string, changes: Partial<ChatMessage>): ChatMessage[] {
  return messages.map((message) => (message.id === id ? { ...message, ...changes } : message));
}
