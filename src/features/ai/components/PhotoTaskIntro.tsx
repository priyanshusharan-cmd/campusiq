import React, { useEffect, useEffectEvent } from 'react';
import { ScrollView } from 'react-native';
import { EmptyState } from '@/components/ui';
import { PHOTO_TASKS, type PhotoTaskName } from '../starters';

interface PhotoTaskIntroProps {
  task: PhotoTaskName;
  /** Who reads the photo, such as "Google". Undefined while no AI is set up. */
  reader?: string;
  onChoose: () => void;
  onSetUp: () => void;
}

const INTROS: Record<PhotoTaskName, { title: string; message: string }> = {
  timetable: { title: 'Add your timetable', message: 'Choose a clear, straight photo. AI reads it, and you check every class before it is saved.' },
  marksheet: { title: 'Add your results', message: 'Choose a clear photo of the whole marksheet. AI reads it, and you check every row before it is saved.' },
};

const NO_MODEL = 'Reading a photo needs AI, which is not set up yet. A free key from Google takes about a minute.';

/** The photos cannot open while the screen is still sliding in. */
const SCREEN_TRANSITION_MS = 500;

/** Opens the photos right away. This page is what is left when the student closes them, or has no AI yet. */
export function PhotoTaskIntro({ task, reader, onChoose, onSetUp }: PhotoTaskIntroProps) {
  const { title, message } = INTROS[task];
  const canRead = reader !== undefined;
  const openPhotos = useEffectEvent(onChoose);

  useEffect(() => {
    if (!canRead) return undefined;
    const timer = setTimeout(() => openPhotos(), SCREEN_TRANSITION_MS);
    return () => clearTimeout(timer);
  }, [canRead]);

  return (
    <ScrollView>
      <EmptyState
        icon={PHOTO_TASKS[task].icon}
        title={title}
        message={canRead ? `${message} It is sent to ${reader} as soon as you choose it.` : NO_MODEL}
        action={canRead ? { label: 'Choose a photo', onPress: onChoose } : { label: 'Set up AI', onPress: onSetUp }}
      />
    </ScrollView>
  );
}
