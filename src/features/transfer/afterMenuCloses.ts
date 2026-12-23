import { Platform } from 'react-native';

const MENU_CLOSE_MS = 500;

/** iOS refuses to open a file picker or share sheet while the menu that asked for it is still sliding away. */
export async function afterMenuCloses(): Promise<void> {
  if (Platform.OS === 'ios') await new Promise((resolve) => setTimeout(resolve, MENU_CLOSE_MS));
}
