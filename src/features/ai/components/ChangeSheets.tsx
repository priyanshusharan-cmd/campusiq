import React from 'react';
import { Button, Sheet, Text } from '@/components/ui';

interface ChangeInfoSheetProps {
  visible: boolean;
  onClose: () => void;
  onTurnOn: () => void;
}

/** What "Change my data" allows, before it is turned on. */
export function ChangeInfoSheet({ visible, onClose, onTurnOn }: ChangeInfoSheetProps) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Let it change my data?" footer={<Button label="Turn on for this chat" block onPress={onTurnOn} />}>
      <Text tone="secondary">You can then write things like “Move Friday&apos;s lab to 2 PM” or “I was absent today”, or send a photo of your timetable.</Text>
      <Text tone="secondary">The assistant prepares the change and you check it. Nothing is saved until you confirm.</Text>
      <Text tone="secondary">It can misread photos and get dates wrong, so look closely before you save.</Text>
    </Sheet>
  );
}

interface ChangeRequestSheetProps {
  visible: boolean;
  onClose: () => void;
  onPrepare: () => void;
  onJustAnswer: () => void;
}

/** For a message that asks for a change while changes are off. Both answers send it. */
export function ChangeRequestSheet({ visible, onClose, onPrepare, onJustAnswer }: ChangeRequestSheetProps) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Prepare this change?"
      message="You check it first. Nothing is saved until you confirm."
      footer={
        <>
          <Button label="Prepare the change" block onPress={onPrepare} />
          <Button label="Just answer" variant="secondary" block onPress={onJustAnswer} />
        </>
      }
    >
      <Text tone="secondary">This also turns on “Change my data” for the rest of this chat.</Text>
    </Sheet>
  );
}
