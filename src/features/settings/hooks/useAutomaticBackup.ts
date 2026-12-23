import { useEffect } from 'react';
import { AppState } from 'react-native';
import { saveAutomaticCopy } from '../data/automaticBackup';

/** Takes a quiet copy of everything each time the student leaves the app. */
export function useAutomaticBackup() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      // A copy that fails is taken the next time. The student's data itself is already saved.
      if (state === 'background') void saveAutomaticCopy().catch(() => undefined);
    });
    return () => subscription.remove();
  }, []);
}
