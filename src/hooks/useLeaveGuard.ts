import { useNavigation, type Href } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';
import { showToast } from '@/components/ui';
import { useRouter } from '@/platform/router';
import { confirmAction } from '@/utils/confirm';
import { useUnloadWarning } from './useUnloadWarning';

interface LeaveGuardOptions {
  hasChanges: boolean;
  /** Saves without asking anything. Leave out while there is something to fix or to confirm first. */
  save?: () => void;
  /** Where to go when the screen was opened from a link and there is nothing to go back to. */
  fallback: Href;
}

/**
 * Asks before a screen with unsaved changes closes, whether by its back button, a swipe or the hardware button.
 * Returns a way to go back without asking, for after saving.
 */
export function useLeaveGuard({ hasChanges, save, fallback }: LeaveGuardOptions): () => void {
  const navigation = useNavigation();
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(false);
  const isUnsaved = hasChanges && !isSaved;
  const onLeave = useRef({ isUnsaved, save });
  useUnloadWarning(isUnsaved);

  usePreventRemove(isUnsaved, async ({ data }) => {
    const confirmed = await confirmAction({ title: 'Leave without saving?', message: 'Your changes on this screen will be lost.', confirmLabel: 'Leave', destructive: true });
    if (!confirmed) return;
    onLeave.current.isUnsaved = false;
    navigation.dispatch(data.action);
  });

  useEffect(() => {
    onLeave.current = { isUnsaved, save };
  }, [isUnsaved, save]);

  // Goes back only once the screen is no longer guarded, which is after this render.
  useEffect(() => {
    if (!isSaved) return;
    if (router.canGoBack()) router.back();
    else router.replace(fallback);
  }, [fallback, isSaved, router]);

  // The browser's own back button cannot be stopped, so offer to save right after it.
  useEffect(
    () => () => {
      const { isUnsaved: wasUnsaved, save: saveNow } = onLeave.current;
      if (wasUnsaved) showToast('You left without saving', saveNow && { label: 'Save', onPress: saveNow });
    },
    [],
  );

  return () => setIsSaved(true);
}
