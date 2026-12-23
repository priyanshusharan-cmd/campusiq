import { useCallback, useEffect, useRef, useState } from 'react';

export type ConnectionCheck = { status: 'idle' } | { status: 'checking' } | { status: 'passed' | 'failed'; message: string };

const NETWORK_ERROR = /fetch|network|abort/i;

/** Runs a connection test and keeps its latest result. A changed key or address makes older results void. */
export function useConnectionCheck(unreachable: string) {
  const [check, setCheck] = useState<ConnectionCheck>({ status: 'idle' });
  const latest = useRef(0);

  // Leaving the screen voids a test that is still running.
  useEffect(() => () => void latest.current++, []);

  const run = useCallback(
    async (test: () => Promise<string>) => {
      const id = ++latest.current;
      const finish = (result: ConnectionCheck) => {
        if (id === latest.current) setCheck(result);
      };
      setCheck({ status: 'checking' });
      try {
        finish({ status: 'passed', message: await test() });
      } catch (error) {
        const known = error instanceof Error && !NETWORK_ERROR.test(error.message);
        finish({ status: 'failed', message: known ? error.message : unreachable });
      }
    },
    [unreachable],
  );

  const reset = useCallback(() => {
    latest.current++;
    setCheck({ status: 'idle' });
  }, []);

  return { check, run, reset };
}
