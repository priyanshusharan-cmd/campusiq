import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

/** Whether the on-screen keyboard is showing. Always false in a browser. */
export function useKeyboardOpen(): boolean {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    const subscriptions = [Keyboard.addListener('keyboardDidShow', () => setIsOpen(true)), Keyboard.addListener('keyboardDidHide', () => setIsOpen(false))];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, []);
  return isOpen;
}
