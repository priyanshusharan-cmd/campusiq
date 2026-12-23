import { useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useEffect, useState } from 'react';
import { useRouter } from '@/platform/router';
import { confirmAction } from '@/utils/confirm';

interface LeaveForm {
  /** Closes the form after saving or deleting, without asking about unsaved changes. */
  leave: () => void;
  /** True once the form is closing, so a second press does nothing. */
  isLeaving: boolean;
}

/** Asks before unsaved changes are lost, whichever way the student leaves: button, gesture or Android Back. */
export function useLeaveForm<Draft extends object>(initial: Draft, draft: Draft): LeaveForm {
  const hasChanges = JSON.stringify(initial) !== JSON.stringify(draft);
  const router = useRouter();
  const navigation = useNavigation();
  const [isLeaving, setIsLeaving] = useState(false);

  usePreventRemove(hasChanges && !isLeaving, async ({ data }) => {
    const discard = await confirmAction({
      title: 'Discard your changes?',
      message: "What you entered here hasn't been saved.",
      confirmLabel: 'Discard',
      destructive: true,
    });
    if (discard) navigation.dispatch(data.action);
  });

  // Runs after the guard above has been lifted.
  useEffect(() => {
    if (isLeaving) router.back();
  }, [isLeaving, router]);

  return { leave: () => setIsLeaving(true), isLeaving };
}
