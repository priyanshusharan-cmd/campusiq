import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLayout } from './useLayout';

/** Browsers report no safe area, but a title pressed against the top edge looks broken there too. */
const MIN_PHONE_INSET = 44;
const WIDE_INSET = 24;

/** Space above the first line of a screen. */
export function useTopInset(): number {
  const { isWide } = useLayout();
  const { top } = useSafeAreaInsets();
  return isWide ? WIDE_INSET : Math.max(top + 4, MIN_PHONE_INSET);
}
