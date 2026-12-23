import { useWindowDimensions } from 'react-native';
import { WIDE_BREAKPOINT } from '@/platform/webLayout';

/** The choice makes a difference only where the window is wide enough for the desktop layout. */
export const useCanChooseLayout = () => useWindowDimensions().width >= WIDE_BREAKPOINT;
