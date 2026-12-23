import { useLayoutEffect, type RefObject } from 'react';
import type { NativeSyntheticEvent, TextInput, TextInputKeyPressEventData, TextInputProps } from 'react-native';

/** In the browser Enter sends, Shift and Enter starts a new line, and the field has to be told to grow. */
export function useComposerInput(field: RefObject<TextInput | null>, text: string, onSend: () => void): Pick<TextInputProps, 'onKeyPress'> {
  useLayoutEffect(() => {
    const area: unknown = field.current;
    if (!(area instanceof HTMLTextAreaElement)) return;
    area.style.setProperty('height', 'auto');
    area.style.setProperty('height', `${area.scrollHeight}px`);
  }, [field, text]);

  const onKeyPress = (event: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
    const { nativeEvent } = event;
    const startsNewLine = 'shiftKey' in nativeEvent && nativeEvent.shiftKey === true;
    const isComposing = 'isComposing' in nativeEvent && nativeEvent.isComposing === true;
    if (nativeEvent.key !== 'Enter' || startsNewLine || isComposing) return;
    event.preventDefault();
    onSend();
  };

  return { onKeyPress };
}
