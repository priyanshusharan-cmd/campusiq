import { useState } from 'react';

/** What a sheet is about. The target stays after closing, so the sheet keeps its content while it slides away. */
export function useSheetTarget<Target>() {
  const [target, setTarget] = useState<Target | null>(null);
  const [visible, setVisible] = useState(false);

  return {
    target,
    visible,
    open: (next: Target) => {
      setTarget(next);
      setVisible(true);
    },
    close: () => setVisible(false),
  };
}
