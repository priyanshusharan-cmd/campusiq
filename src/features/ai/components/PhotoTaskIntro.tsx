import React from 'react';
import { ScrollView } from 'react-native';
import { Button, EmptyState } from '@/components/ui';
import { PHOTO_TASKS, type PhotoTaskName } from '../starters';

interface PhotoTaskIntroProps {
  task: PhotoTaskName;
  hasModel: boolean;
  onChoose: () => void;
  onSetUp: () => void;
  /** Another way to get the same thing done. */
  onImport: () => void;
}

const INTROS: Record<PhotoTaskName, { title: string; message: string }> = {
  timetable: { title: 'Add your timetable', message: 'Choose a clear, straight photo. Gemma reads it, and you check every class before it is saved.' },
  marksheet: { title: 'Add your results', message: 'Choose a clear photo of the whole marksheet. Gemma reads it, and you check every row before it is saved.' },
};

const NO_MODEL = 'Reading a photo needs Gemma, which is not set up yet. A free key from Google takes about a minute.';

/** Opens straight on the task when the student came here to add a photo. */
export function PhotoTaskIntro({ task, hasModel, onChoose, onSetUp, onImport }: PhotoTaskIntroProps) {
  const { title, message } = INTROS[task];
  return (
    <ScrollView>
      <EmptyState
        icon={PHOTO_TASKS[task].icon}
        title={title}
        message={hasModel ? message : NO_MODEL}
        action={hasModel ? { label: 'Choose a photo', onPress: onChoose } : { label: 'Set up Gemma', onPress: onSetUp }}
      />
      {hasModel ? null : <Button label="Import a list instead" variant="quiet" onPress={onImport} style={{ alignSelf: 'center' }} />}
    </ScrollView>
  );
}
