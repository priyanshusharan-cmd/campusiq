import type { RefObject } from 'react';
import type { TextInput, TextInputProps } from 'react-native';

/** On phones the field grows by itself and Return starts a new line, so only the send button sends. */
export function useComposerInput(_field: RefObject<TextInput | null>, _text: string, _onSend: () => void): Pick<TextInputProps, 'onKeyPress'> {
  return {};
}
