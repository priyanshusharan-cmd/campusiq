import { useContext } from 'react';
import { LayoutContext, type AppLayout } from '@/platform/LayoutContext';

/** Size of the app frame and whether it has room for the desktop layout. */
export function useLayout(): AppLayout {
  return useContext(LayoutContext);
}
