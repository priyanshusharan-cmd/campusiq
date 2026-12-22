import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';
import { Icon } from './Icon';
import { Text } from './Text';

interface AvatarProps {
  name?: string;
  uri?: string;
  size?: number;
  /** White on the sky, tinted elsewhere. */
  onSky?: boolean;
}

/** Photo, then first initial, then a person icon. Decorative: label the control that holds it. */
export function Avatar({ name, uri, size = 40, onSky = false }: AvatarProps) {
  const { colors } = useTheme();
  const initial = name?.trim().charAt(0).toUpperCase();
  const ink = onSky ? '#174F9E' : colors.onPrimarySoft;
  const shape = { width: size, height: size, borderRadius: size / 2 };

  if (uri) return <Image source={{ uri }} style={shape} contentFit="cover" accessible={false} />;
  return (
    <View aria-hidden style={[styles.fallback, shape, { backgroundColor: onSky ? '#FFFFFF' : colors.primarySoft }]}>
      {initial ? (
        <Text variant="bodySemiBold" color={ink} style={{ fontSize: size * 0.42, lineHeight: size * 0.52 }} allowFontScaling={false}>
          {initial}
        </Text>
      ) : (
        <Icon name="person" size={size * 0.5} color={ink} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center' },
});
