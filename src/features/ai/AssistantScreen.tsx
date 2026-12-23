import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import { IconButton, Screen, showToast } from '@/components/ui';
import { Alert } from '@/platform/alert';
import ImageDropZone from '@/platform/ImageDropZone';
import { ChangeInfoSheet, ChangeRequestSheet } from './components/ChangeSheets';
import { ChatStart } from './components/ChatStart';
import { Composer } from './components/Composer';
import { MessageList } from './components/MessageList';
import { useChatStore } from './chats/chatStore';
import { AnswererButton } from './components/AnswererButton';
import { PhotoTaskIntro } from './components/PhotoTaskIntro';
import { useAiProviders } from './hooks/useAiProviders';
import { useAssistantChat } from './hooks/useAssistantChat';
import { useFollowLatest } from './hooks/useFollowLatest';
import { PROVIDERS } from './providers/catalog';
import type { Question } from './messages';
import type { ChatPhoto } from './photos/chatPhoto';
import { pickPhoto } from './photos/pickPhoto';
import { ReviewScreen } from './review/ReviewScreen';
import { isActionRequest } from './services/actionDraft';
import { PHOTO_TASKS, type PhotoTaskName } from './starters';

/** How many past chats an empty chat offers to continue. */
const RECENT_CHATS = 3;

type OpenSheet = 'about-changes' | 'change-request' | null;

const showPhotoError = (message: string) => Alert.alert("Couldn't add this photo", message);

/** Lets the student choose a photo, and explains when one can't be used. */
async function choosePhoto(): Promise<ChatPhoto | null> {
  try {
    return await pickPhoto();
  } catch (error) {
    showPhotoError(error instanceof Error ? error.message : 'Try another one.');
    return null;
  }
}

interface AssistantScreenProps {
  /** Opens on adding this kind of photo. */
  start?: PhotoTaskName;
  /** A past chat to continue. */
  openChatId?: string;
  /** `start` or `openChatId` has been dealt with. */
  onRequestDone: () => void;
}

/** Questions about the student's college life, and changes to it that they check before saving. */
export function AssistantScreen({ start, openChatId, onRequestDone }: AssistantScreenProps) {
  const router = useRouter();
  const providers = useAiProviders();
  const reader = providers.ready.at(0);
  const hasModel = reader !== undefined;
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<ChatPhoto | null>(null);
  const [canChangeData, setCanChangeData] = useState(false);
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const { scrollProps, followAgain, setQuestionTop } = useFollowLatest();
  const chat = useAssistantChat((messageId) => {
    Keyboard.dismiss();
    setReviewId(messageId);
  });

  const chats = useChatStore((s) => s.chats);

  useEffect(() => {
    if (!openChatId) return;
    const saved = chats.find(({ id }) => id === openChatId);
    if (saved) {
      setReviewId(null);
      chat.open(saved);
    }
    onRequestDone();
  }, [chat, chats, onRequestDone, openChatId]);

  const ask = (question: Question) => {
    followAgain();
    chat.send(question);
  };
  const sendDraft = (changes: boolean) => {
    setSheet(null);
    setCanChangeData(changes);
    ask({ text, photo: photo ?? undefined, changes });
    setText('');
    setPhoto(null);
  };
  const send = () => {
    if (!canChangeData && isActionRequest(text)) setSheet('change-request');
    else sendDraft(canChangeData);
  };
  const toggleChanges = () => {
    if (!canChangeData) return setSheet('about-changes');
    setCanChangeData(false);
    showToast('It can no longer change your data');
  };
  const pick = async () => {
    const picked = await choosePhoto();
    if (picked) setPhoto(picked);
  };
  const setUp = () => router.push('/settings/assistant');
  const startPhotoTask = async (task: PhotoTaskName) => {
    if (!hasModel) return setUp();
    const picked = await choosePhoto();
    if (!picked) return;
    setCanChangeData(true);
    ask({ text: PHOTO_TASKS[task].request, photo: picked, changes: true });
  };

  const reviewed = chat.messages.find(({ id }) => id === reviewId)?.proposal;
  if (reviewId && reviewed) {
    return (
      <ReviewScreen
        draft={reviewed.draft}
        onChangeDraft={(draft) => chat.updateDraft(reviewId, draft)}
        onClose={() => setReviewId(null)}
        onSaved={(draft, summary, undo) => {
          chat.markSaved(reviewId, draft, summary);
          setReviewId(null);
          showToast('Changes saved', {
            label: 'Undo',
            onPress: () => {
              undo();
              chat.markUndone(reviewId, draft);
            },
          });
        }}
      />
    );
  }

  const isEmpty = chat.messages.length === 0;
  return (
    <ImageDropZone disabled={chat.isAnswering} onImage={setPhoto} onError={showPhotoError}>
      <Screen
        title="Ask"
        back={false}
        isTab
        actions={
          <>
            {isEmpty ? null : <IconButton icon="add" label="New chat" onPress={chat.startNew} />}
            <IconButton icon="time-outline" label="Past chats" onPress={() => router.push('/chats')} />
            <AnswererButton {...providers} />
          </>
        }
        scroll={false}
        footer={
          <Composer
            text={text}
            onChangeText={setText}
            photo={photo}
            onChangePhoto={setPhoto}
            onPickPhoto={() => void pick()}
            onPhotoError={showPhotoError}
            canChangeData={canChangeData}
            onToggleChanges={toggleChanges}
            isAnswering={chat.isAnswering}
            onSend={send}
            onStop={chat.stop}
          />
        }
      >
        {isEmpty && start ? (
          <PhotoTaskIntro task={start} reader={reader && PROVIDERS[reader].company} onChoose={() => void startPhotoTask(start)} onSetUp={setUp} onImport={() => router.push('/import-subjects')} onLeave={onRequestDone} />
        ) : isEmpty ? (
          <ChatStart hasModel={hasModel} recent={chats.slice(0, RECENT_CHATS)} onOpenChat={chat.open} onShowChats={() => router.push('/chats')} onAsk={(question) => ask({ text: question, changes: false })} onPhotoTask={(task) => void startPhotoTask(task)} onSetUp={setUp} />
        ) : (
          <MessageList messages={chat.messages} scrollProps={scrollProps} onQuestionTop={setQuestionTop} onRetry={chat.retry} onReview={setReviewId} />
        )}
      </Screen>
      <ChangeInfoSheet
        visible={sheet === 'about-changes'}
        onClose={() => setSheet(null)}
        onTurnOn={() => {
          setCanChangeData(true);
          setSheet(null);
        }}
      />
      <ChangeRequestSheet visible={sheet === 'change-request'} onClose={() => setSheet(null)} onPrepare={() => sendDraft(true)} onJustAnswer={() => sendDraft(false)} />
    </ImageDropZone>
  );
}
