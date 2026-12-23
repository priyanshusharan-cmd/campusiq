import { useCallback, useEffect, useRef, useState } from 'react';
import { generateId } from '@/types';
import { useChatStore } from '../chats/chatStore';
import type { SavedChat } from '../chats/savedChat';
import { getOpenDraft, getQuestionText, updateMessage, type ChatMessage, type Proposal, type Question } from '../messages';
import { prepareAcademicActions } from '../services/academicActions';
import { actionCount, type AcademicActionDraft } from '../services/actionDraft';
import { askCampusIQAI, type AIProgress } from '../services/aiService';

interface AnswerRequest {
  question: Question;
  history: readonly ChatMessage[];
  signal: AbortSignal;
  onProgress: (progress: AIProgress) => void;
}

async function answer({ question, history, signal, onProgress }: AnswerRequest): Promise<Partial<ChatMessage>> {
  const text = getQuestionText(question);
  if (!question.changes) {
    const { reply, provider, notice } = await askCampusIQAI(text, question.photo, onProgress, { history: [...history], signal });
    return { content: reply, provider, notice };
  }
  const { draft, provider, notice } = await prepareAcademicActions(text, question.photo, [...history], signal, onProgress, getOpenDraft(history, question));
  const hasChanges = actionCount(draft) > 0;
  return {
    content: draft.message || (hasChanges ? 'Your changes are ready to check.' : 'What would you like to change?'),
    provider,
    notice,
    proposal: hasChanges ? { draft, isSaved: false } : undefined,
  };
}

const getErrorMessage = (error: unknown) => (error instanceof Error ? error.message : 'No answer came back. Check your AI keys in Settings.');

/** The conversation. An answer keeps coming while the student looks at another tab. */
export function useAssistantChat(onProposal: (messageId: string) => void) {
  const [chatId, setChatId] = useState(generateId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isAnswering, setIsAnswering] = useState(false);
  const activeRequest = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    if (!activeRequest.current) return;
    activeRequest.current.abort();
    activeRequest.current = null;
    setIsAnswering(false);
    setMessages((current) => current.map((message) => (message.pending ? { ...message, pending: false, failed: true, status: undefined, notice: 'Stopped before the end.' } : message)));
  }, []);
  useEffect(() => stop, [stop]);

  const saveChat = useChatStore((s) => s.saveChat);
  // Not while an answer is being written, which changes many times a second.
  useEffect(() => {
    if (!isAnswering) saveChat(chatId, messages);
  }, [chatId, isAnswering, messages, saveChat]);

  const show = (id: string, next: ChatMessage[]) => {
    stop();
    setChatId(id);
    setMessages(next);
  };

  const ask = async (question: Question, history: readonly ChatMessage[]) => {
    if (activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    const isCurrent = () => activeRequest.current === controller;
    const answerId = generateId();
    const update = (changes: Partial<ChatMessage>) => {
      if (isCurrent()) setMessages((current) => updateMessage(current, answerId, changes));
    };

    const asked: ChatMessage[] = [...history, { id: generateId(), role: 'user', content: question.text.trim(), image: question.photo }];
    // The question is safe even if the app closes before the answer is there.
    saveChat(chatId, asked);
    setIsAnswering(true);
    setMessages([
      ...asked,
      { id: answerId, role: 'assistant', content: '', pending: true, question, status: question.changes ? 'Preparing your changes…' : 'Preparing your answer…' },
    ]);
    try {
      const result = await answer({ question, history, signal: controller.signal, onProgress: ({ content, provider, status }) => update({ content, provider, status }) });
      update({ ...result, pending: false, status: undefined, question: undefined });
      if (result.proposal && isCurrent()) onProposal(answerId);
    } catch (error) {
      update({ pending: false, failed: true, status: undefined, provider: undefined, content: getErrorMessage(error) });
    } finally {
      if (isCurrent()) {
        activeRequest.current = null;
        setIsAnswering(false);
      }
    }
  };

  const setProposal = (id: string, proposal: Proposal, content?: string) =>
    setMessages((current) => updateMessage(current, id, content === undefined ? { proposal } : { proposal, content }));

  return {
    messages,
    isAnswering,
    stop,
    startNew: () => show(generateId(), []),
    open: ({ id, messages: saved }: SavedChat) => show(id, saved),
    send: (question: Question) => void ask(question, messages),
    /** Asks the question of the last answer again, in place of that answer. */
    retry: () => {
      const question = messages.at(-1)?.question;
      if (question) void ask(question, messages.slice(0, -2));
    },
    updateDraft: (id: string, draft: AcademicActionDraft) => setProposal(id, { draft, isSaved: false }),
    markSaved: (id: string, draft: AcademicActionDraft, summary: string) =>
      setProposal(id, { draft, isSaved: true }, `Saved:\n\n${summary.split('\n').map((line) => `- ${line}`).join('\n')}`),
    markUndone: (id: string, draft: AcademicActionDraft) => setProposal(id, { draft, isSaved: false }, 'Undone. Everything is as it was before.'),
  };
}
