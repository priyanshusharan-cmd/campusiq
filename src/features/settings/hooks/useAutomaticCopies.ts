import { useEffect, useState } from 'react';
import { readCopies, type ReadableCopy } from '../data/automaticBackup';

/** The automatic backups on this device, newest first. Null until they have been read. */
export function useAutomaticCopies(enabled = true): ReadableCopy[] | null {
  const [copies, setCopies] = useState<ReadableCopy[] | null>(null);
  useEffect(() => {
    if (!enabled) return undefined;
    let isCurrent = true;
    void readCopies().then((found) => {
      if (isCurrent) setCopies(found);
    });
    return () => {
      isCurrent = false;
    };
  }, [enabled]);
  return copies;
}
