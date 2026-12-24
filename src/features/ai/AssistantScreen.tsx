import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, type TextInput } from 'react-native';
import { IconButton, Screen, showToast } from '@/components/ui';
import { Alert } from '@/platform/alert';
import { useProfileStore } from '@/stores';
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
import { describeSaved } from './review/reviewSections';
import { isActionRequest } from './services/actionDraft';
import { PHOTO_TASKS, type PhotoTaskName } from './starters';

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
  /** Set when the screen was opened for this one task. It then has a back button, and saving returns too. */
  photoTask?: { name: PhotoTaskName; onLeave: () => void };
  /** A past chat to continue. */
  openChatId?: string;
  onChatOpened?: () => void;
}

/** Questions about the student's college life, and changes to it that they check before saving. */
export function AssistantScreen({ photoTask, openChatId, onChatOpened }: AssistantScreenProps) {
  const router = useRouter();
  const providers = useAiProviders();
  const reader = providers.ready.at(0);
  const hasModel = reader !== undefined;
  const input = useRef<TextInput>(null);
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
    if (saved) chat.open(saved);
    onChatOpened?.();
  }, [chat, chats, onChatOpened, openChatId]);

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
  };
  const pick = async () => {
    const picked = await choosePhoto();
    if (picked) setPhoto(picked);
  };
  const suggest = (suggestion: string) => {
    setText(suggestion);
    input.current?.focus();
  };
  const setUp = () => router.push('/settings/assistant');
  const sendPhotoTask = (task: PhotoTaskName, taskPhoto: ChatPhoto) => {
    setCanChangeData(true);
    ask({ text: PHOTO_TASKS[task].request, photo: taskPhoto, changes: true });
  };
  const startPhotoTask = async (task: PhotoTaskName) => {
    if (!hasModel) return setUp();
    const picked = await choosePhoto();
    if (picked) sendPhotoTask(task, picked);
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
          showToast(describeSaved(draft, useProfileStore.getState().profile?.currentSemester ?? 1), {
            label: 'Undo',
            onPress: () => {
              undo();
              chat.markUndone(reviewId, draft);
            },
          });
          photoTask?.onLeave();
        }}
      />
    );
  }

  const isEmpty = chat.messages.length === 0;
  const waitsForPhoto = isEmpty ? photoTask?.name : undefined;
  const drop = (dropped: ChatPhoto) => (waitsForPhoto && hasModel ? sendPhotoTask(waitsForPhoto, dropped) : setPhoto(dropped));
  return (
    <ImageDropZone disabled={chat.isAnswering || (waitsForPhoto !== undefined && !hasModel)} onImage={drop} onError={showPhotoError}>
      <Screen
        title={photoTask ? PHOTO_TASKS[photoTask.name].screen : 'Ask'}
        back={photoTask !== undefined}
        onBack={photoTask?.onLeave}
        isTab={!photoTask}
        actions={
          photoTask ? null : <>
            {hasModel ? <AnswererButton {...providers} /> : null}
            <IconButton icon="time-outline" label="Past Chats" onPress={() => router.push('/chats')} />
            {isEmpty ? null : <IconButton icon="create-outline" label="New Chat" onPress={chat.startNew} />}
          </>
        }
        scroll={false}
        footer={
          waitsForPhoto ? null : <Composer
            inputRef={input}
            text={text}
            onChangeText={setText}
            photo={photo}
            onChangePhoto={setPhoto}
            onPickPhoto={() => void pick()}
            onPhotoError={showPhotoError}
            onPhotoTask={(task) => void startPhotoTask(task)}
            canChangeData={canChangeData}
            onToggleChanges={toggleChanges}
            isAnswering={chat.isAnswering}
            onSend={send}
            onStop={chat.stop}
          />
        }
      >
        {waitsForPhoto ? (
          <PhotoTaskIntro task={waitsForPhoto} reader={reader && PROVIDERS[reader].company} onChoose={() => void startPhotoTask(waitsForPhoto)} onSetUp={setUp} />
        ) : isEmpty ? (
          <ChatStart isWriting={text.trim() !== '' || photo !== null} onSuggest={suggest} />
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
