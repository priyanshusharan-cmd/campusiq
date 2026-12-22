import { createContext } from 'react';

export interface AppLayout {
  /** Side navigation and multi-column screens. */
  isWide: boolean;
  /** Width available to a screen, without the side navigation. */
  width: number;
  height: number;
}

export const LayoutContext = createContext<AppLayout>({ isWide: false, width: 390, height: 844 });
