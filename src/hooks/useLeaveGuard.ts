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
  /** False leaves right away and offers to save afterwards, for screens to try things out on. */
  asks?: boolean;
  /** Where to go when the screen was opened from a link and there is nothing to go back to. */
  fallback: Href;
}

/**
 * Asks before a screen with unsaved changes closes, whether by its back button, a swipe or the hardware button.
 * Returns a way to go back without asking, for after saving.
 */
export function useLeaveGuard({ hasChanges, save, asks = true, fallback }: LeaveGuardOptions): () => void {
  const navigation = useNavigation();
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(false);
  /** The step back that the student confirmed. */
  const [confirmedAction, setConfirmedAction] = useState<Parameters<typeof navigation.dispatch>[0] | null>(null);
  const isUnsaved = hasChanges && !isSaved && !confirmedAction;
  const onLeave = useRef({ isUnsaved, save });
  useUnloadWarning(isUnsaved);

  usePreventRemove(isUnsaved && asks, async ({ data }) => {
    const confirmed = await confirmAction({ title: 'Leave Without Saving?', message: 'Your changes on this screen will be lost.', confirmLabel: 'Leave', destructive: true });
    if (confirmed) setConfirmedAction(data.action);
  });

  useEffect(() => {
    onLeave.current = { isUnsaved, save };
  }, [isUnsaved, save]);

  // Both of these go back only once the screen is no longer guarded, which is after this render.
  // Going back while it still is brings the phone and the app out of step, and the screen returns.
  useEffect(() => {
    if (confirmedAction) navigation.dispatch(confirmedAction);
  }, [confirmedAction, navigation]);

  useEffect(() => {
    if (!isSaved) return;
    if (router.canGoBack()) router.back();
    else router.replace(fallback);
  }, [fallback, isSaved, router]);

  // Nothing was asked: the browser's own back button cannot be stopped, and some screens never ask.
  useEffect(
    () => () => {
      const { isUnsaved: wasUnsaved, save: saveNow } = onLeave.current;
      if (wasUnsaved) showToast('You left without saving', saveNow && { label: 'Save', onPress: saveNow });
    },
    [],
  );

  return () => setIsSaved(true);
}
