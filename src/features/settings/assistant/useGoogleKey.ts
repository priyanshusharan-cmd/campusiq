import { useEffect, useState } from 'react';
import { checkGoogleConnection } from '@/features/ai/services/connectionChecks';
import { getGoogleApiKey, setGoogleApiKey } from '@/platform/googleApiKey';
import { useConnectionCheck } from './useConnectionCheck';

/** The saved Google key, without ever showing it, and whether it works. */
export function useGoogleKey() {
  const [hasKey, setHasKey] = useState(false);
  const { check, run, reset } = useConnectionCheck('Could not reach Google. Check your internet connection and try again.');

  useEffect(() => {
    let active = true;
    getGoogleApiKey()
      .then((key) => active && setHasKey(key !== ''))
      // A key that can't be read has to be added again.
      .catch(() => active && setHasKey(false));
    return () => {
      active = false;
    };
  }, []);

  const save = async (key: string) => {
    await setGoogleApiKey(key);
    setHasKey(key !== '');
    reset();
  };

  return { hasKey, check, save, test: () => run(async () => checkGoogleConnection(await getGoogleApiKey())) };
}
