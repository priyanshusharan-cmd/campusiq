import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { Text, type TextProps } from '@/components/ui';
import { useTheme } from '@/theme';
import { inlineParts } from '../services/answerFormat';

/** Code needs a font where every character is equally wide. Figtree has none. */
export const MONOSPACE = Platform.select({ ios: 'Menlo', default: 'monospace' });

interface AnswerTextProps extends Omit<TextProps, 'children'> {
  text: string;
}

/** Text with bold, italic and code parts. Can be selected and copied. */
export function AnswerText({ text, ...props }: AnswerTextProps) {
  const { colors, fontFamily } = useTheme();
  const partStyles = {
    plain: undefined,
    bold: { fontFamily: fontFamily.bold },
    italic: styles.italic,
    code: { fontFamily: MONOSPACE, backgroundColor: colors.surfaceMuted },
  };
  return (
    <Text selectable {...props}>
      {inlineParts(text).map((part, index) => (
        <Text key={index} variant={props.variant} tone="inherit" style={partStyles[part.style]}>
          {part.text}
        </Text>
      ))}
    </Text>
  );
}

const styles = StyleSheet.create({
  italic: { fontStyle: 'italic' },
});
