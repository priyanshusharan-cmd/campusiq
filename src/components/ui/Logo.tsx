import { Image } from 'expo-image';
import React from 'react';
import dark from '@/assets/images/logo-dark.png';
import light from '@/assets/images/logo-light.png';
import { useTheme } from '@/theme';

/** The app icon: the campus in the morning, or at night in dark mode. */
export function Logo({ size }: { size: number }) {
  const { isDark } = useTheme();
  return <Image source={isDark ? dark : light} style={{ width: size, height: size }} contentFit="contain" accessibilityLabel="CampusIQ logo" />;
}
