import { useSyncExternalStore } from 'react';
import { startOfMinute } from 'date-fns';

const CHECK_INTERVAL_MS = 10_000;

let currentMinute = startOfMinute(new Date());

/** Returns the same Date for a whole minute, so React only re-renders when it changes. */
function getCurrentMinute(): Date {
  const latest = startOfMinute(new Date());
  if (latest.getTime() !== currentMinute.getTime()) currentMinute = latest;
  return currentMinute;
}

function subscribe(checkForChange: () => void): () => void {
  const timer = setInterval(checkForChange, CHECK_INTERVAL_MS);
  return () => clearInterval(timer);
}

/** The current time to the minute. Keeps "what's next" and attendance right while a screen stays open. */
export function useCurrentMinute(): Date {
  return useSyncExternalStore(subscribe, getCurrentMinute, getCurrentMinute);
}
