import { useRef } from 'react';
import type { TextInput } from 'react-native';

/** On phones the field grows by itself and Return starts a new line, so only the send button sends. */
export function useComposerInput(_text: string, _onSend: () => void) {
  return { ref: useRef<TextInput>(null) };
}
