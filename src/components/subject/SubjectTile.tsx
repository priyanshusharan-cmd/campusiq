import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ensureReadable, mix, useTheme } from '@/theme';
import { getSubjectIcon } from '@/utils/subjectTheme';

interface SubjectTileProps {
  name: string;
  code?: string;
  color: string;
  /** Icon the student picked. Without one the subject's name decides. */
  icon?: string;
  size?: number;
}

const isIoniconName = (name: string): name is keyof typeof Ionicons.glyphMap => name in Ionicons.glyphMap;

/** A quiet tinted square with the subject's icon. Decorative: the subject's name is always beside it. */
export const SubjectTile = React.memo(function SubjectTile({ name, code = '', color, icon, size = 40 }: SubjectTileProps) {
  const { colors, isDark } = useTheme();
  const background = mix(colors.surface, color, isDark ? 0.28 : 0.14);
  const iconName = icon && isIoniconName(icon) ? icon : getSubjectIcon(name, code);

  return (
    <View aria-hidden style={[styles.tile, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: background }]}>
      <Ionicons name={iconName} size={Math.round(size * 0.52)} color={ensureReadable(color, background, colors.textPrimary)} />
    </View>
  );
});

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
});
