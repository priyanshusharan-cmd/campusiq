import * as ImagePicker from 'expo-image-picker';
import { useProfileStore } from '@/stores';
import { deleteAvatarFile, locateAvatarFile, saveAvatarFile } from './avatarFile';

const getAvatarUri = () => useProfileStore.getState().profile?.avatarUri;

function setAvatarUri(avatarUri: string | undefined) {
  const { profile, setProfile, updateProfile } = useProfileStore.getState();
  if (profile) updateProfile({ avatarUri });
  else setProfile({ avatarUri });
}

/** Lets the student choose and crop a photo. Resolves to false when they close the picker. */
export async function chooseAvatar(): Promise<boolean> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 });
  if (result.canceled) return false;
  const previous = getAvatarUri();
  setAvatarUri(await saveAvatarFile(result.assets[0]));
  if (previous) deleteAvatarFile(previous);
  return true;
}

export function removeAvatar() {
  const uri = getAvatarUri();
  setAvatarUri(undefined);
  if (uri) deleteAvatarFile(uri);
}

/** Runs at launch so that a moved or missing photo never shows as a blank circle. */
export async function restoreAvatar(): Promise<void> {
  const saved = getAvatarUri();
  if (!saved) return;
  const current = await locateAvatarFile(saved);
  if (current !== saved) setAvatarUri(current);
}
