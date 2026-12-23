import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Button, EmptyState } from '@/components/ui';
import { PHOTO_TASKS, type PhotoTaskName } from '../starters';

interface PhotoTaskIntroProps {
  task: PhotoTaskName;
  /** Who reads the photo, such as "Google". Undefined while no AI is set up. */
  reader?: string;
  onChoose: () => void;
  onSetUp: () => void;
  /** Another way to get the same thing done. */
  onImport: () => void;
  onLeave: () => void;
}

const INTROS: Record<PhotoTaskName, { title: string; message: string }> = {
  timetable: { title: 'Add your timetable', message: 'Choose a clear, straight photo. AI reads it, and you check every class before it is saved.' },
  marksheet: { title: 'Add your results', message: 'Choose a clear photo of the whole marksheet. AI reads it, and you check every row before it is saved.' },
};

const NO_MODEL = 'Reading a photo needs AI, which is not set up yet. A free key from Google takes about a minute.';

/** Opens straight on the task when the student came here to add a photo. */
export function PhotoTaskIntro({ task, reader, onChoose, onSetUp, onImport, onLeave }: PhotoTaskIntroProps) {
  const { title, message } = INTROS[task];
  return (
    <ScrollView>
      <EmptyState
        icon={PHOTO_TASKS[task].icon}
        title={title}
        message={reader ? `${message} It is sent to ${reader} as soon as you choose it.` : NO_MODEL}
        action={reader ? { label: 'Choose a photo', onPress: onChoose } : { label: 'Set up AI', onPress: onSetUp }}
      />
      {reader ? null : <Button label="Import a list instead" variant="quiet" onPress={onImport} style={styles.other} />}
      <Button label="Ask something else" variant="quiet" onPress={onLeave} style={styles.other} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  other: { alignSelf: 'center' },
});
