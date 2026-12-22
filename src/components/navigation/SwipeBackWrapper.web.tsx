import React from 'react';

/** The browser's own back gesture already does this. */
export function SwipeBackWrapper({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
