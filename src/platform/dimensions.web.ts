import { Dimensions as BrowserDimensions, useWindowDimensions as useBrowserDimensions } from 'react-native';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { frameWidth } from './webLayout';

/** Window size as the app sees it: a phone column on large screens unless the desktop layout is on. */
export const Dimensions = {
  get(name: 'window' | 'screen') {
    const size = BrowserDimensions.get(name);
    return { ...size, width: frameWidth(size.width, useSettingsStore.getState().webLayout) };
  },
};

export function useWindowDimensions() {
  const size = useBrowserDimensions();
  const mode = useSettingsStore((s) => s.webLayout);
  return { ...size, width: frameWidth(size.width, mode) };
}
