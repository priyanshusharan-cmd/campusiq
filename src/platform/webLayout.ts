/** Width of the phone layout on large screens. */
export const APP_WIDTH = 430;

/** From this window width the web app switches to the desktop layout. */
export const WIDE_BREAKPOINT = 960;

export type WebLayoutMode = 'auto' | 'phone';

export function usesDesktopLayout(windowWidth: number, mode: WebLayoutMode): boolean {
  return mode === 'auto' && windowWidth >= WIDE_BREAKPOINT;
}

/** Width of the app frame: the whole window on desktop, a phone column otherwise. */
export function frameWidth(windowWidth: number, mode: WebLayoutMode): number {
  if (usesDesktopLayout(windowWidth, mode)) return windowWidth;
  return windowWidth >= WIDE_BREAKPOINT ? APP_WIDTH : windowWidth;
}
