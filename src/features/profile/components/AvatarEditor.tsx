import React, { useState } from 'react';
import { ActionMenu, Avatar, PressableScale } from '@/components/ui';
import { Alert } from '@/platform/alert';
import { chooseAvatar, removeAvatar } from '../avatar/avatar';

interface AvatarEditorProps {
  name?: string;
  uri?: string;
}

/** The profile photo. Pressing it offers to change or remove it. */
export function AvatarEditor({ name, uri }: AvatarEditorProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const choose = async () => {
    try {
      await chooseAvatar();
    } catch (error) {
      Alert.alert("Couldn't use this photo", error instanceof Error ? error.message : 'Try another one.');
    }
  };
  return (
    <>
      <PressableScale accessibilityLabel={uri ? 'Change your photo' : 'Add a photo'} onPress={() => setMenuOpen(true)}>
        <Avatar name={name} uri={uri} size={64} />
      </PressableScale>
      <ActionMenu
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Profile Photo"
        actions={[
          { label: uri ? 'Choose Another Photo' : 'Choose a Photo', icon: 'image-outline', onPress: () => void choose() },
          ...(uri ? [{ label: 'Remove Photo', icon: 'trash-outline' as const, destructive: true, onPress: removeAvatar }] : []),
        ]}
      />
    </>
  );
}
