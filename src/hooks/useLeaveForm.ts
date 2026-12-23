import { useState } from 'react';
import { useLeaveGuard } from './useLeaveGuard';

interface LeaveForm {
  /** Closes the form after saving or deleting, without asking about unsaved changes. */
  leave: () => void;
  /** True once the form is closing, so a second press does nothing. */
  isLeaving: boolean;
}

/** Guards a form whose changes are only saved by its button. */
export function useLeaveForm<Draft extends object>(initial: Draft, draft: Draft): LeaveForm {
  const [isLeaving, setIsLeaving] = useState(false);
  const close = useLeaveGuard({ hasChanges: JSON.stringify(initial) !== JSON.stringify(draft), fallback: '/' });
  return {
    leave: () => {
      setIsLeaving(true);
      close();
    },
    isLeaving,
  };
}
