import React from 'react';
import { Linking } from 'react-native';
import { Icon, ListRow } from '@/components/ui';
import { useTheme } from '@/theme';

interface LinkRowProps {
  title: string;
  url: string;
}

/** Opens a web page outside the app, which its icon says before the student presses it. */
export function LinkRow({ title, url }: LinkRowProps) {
  const { colors } = useTheme();
  return <ListRow title={title} accessibilityHint="Opens in the browser" trailing={<Icon name="open-outline" size={18} color={colors.textTertiary} />} onPress={() => void Linking.openURL(url)} />;
}
