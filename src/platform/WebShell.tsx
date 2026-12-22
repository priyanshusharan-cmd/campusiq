import React, { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { LayoutContext } from './LayoutContext';

/** Tablets keep the phone structure; screens cap their own reading width. */
export function WebShell({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const layout = useMemo(() => ({ isWide: false, width, height }), [width, height]);
  return <LayoutContext.Provider value={layout}>{children}</LayoutContext.Provider>;
}
