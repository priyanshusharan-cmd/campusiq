import { Easing } from 'react-native-reanimated';

export const duration = { press: 110, state: 180, sheet: 280, sheetClose: 200 } as const;

export const easing = {
  out: Easing.bezier(0.23, 1, 0.32, 1),
  inOut: Easing.bezier(0.77, 0, 0.175, 1),
} as const;
