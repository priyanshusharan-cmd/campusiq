import { useLayoutEffect, useRef } from 'react';
import type { NativeSyntheticEvent, TextInput, TextInputKeyPressEventData } from 'react-native';

/** In the browser Enter sends, Shift and Enter starts a new line, and the field has to be told to grow. */
export function useComposerInput(text: string, onSend: () => void) {
  const ref = useRef<TextInput>(null);

  useLayoutEffect(() => {
    const field: unknown = ref.current;
    if (!(field instanceof HTMLTextAreaElement)) return;
    field.style.height = 'auto';
    field.style.height = `${field.scrollHeight}px`;
  }, [text]);

  const onKeyPress = (event: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
    const { nativeEvent } = event;
    const startsNewLine = 'shiftKey' in nativeEvent && nativeEvent.shiftKey === true;
    const isComposing = 'isComposing' in nativeEvent && nativeEvent.isComposing === true;
    if (nativeEvent.key !== 'Enter' || startsNewLine || isComposing) return;
    event.preventDefault();
    onSend();
  };

  return { ref, onKeyPress };
}
