import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { MIN_TOUCH, readableOn, subjectColors, useTheme } from '@/theme';
import { FieldFrame } from './FieldFrame';

interface ColorPickerProps {
  label?: string;
  colors?: readonly string[];
  value: string;
  onChange: (color: string) => void;
}

/** Names keep the choices usable without seeing the colours. */
const COLOR_NAMES: Record<string, string> = {
  '#2050E0': 'Blue',
  '#D8401F': 'Orange red',
  '#0A7A5E': 'Green',
  '#B52A78': 'Pink',
  '#FFBE1A': 'Yellow',
  '#0B7C93': 'Teal',
  '#6A3FC4': 'Purple',
  '#A8480B': 'Rust',
  '#3F7D20': 'Leaf green',
  '#C22B45': 'Red',
  '#3A5A8C': 'Slate blue',
  '#8A5A00': 'Bronze',
};

export function ColorPicker({ label = 'Colour', colors: choices = subjectColors, value, onChange }: ColorPickerProps) {
  const { colors } = useTheme();
  // A colour saved by an older version stays selectable.
  const options = !value || choices.includes(value) ? choices : [value, ...choices];

  return (
    <FieldFrame label={label}>
      <View role="radiogroup" accessibilityLabel={label} style={styles.row}>
        {options.map((color) => {
          const selected = color === value;
          return (
            <Pressable
              key={color}
              accessibilityRole="radio"
              accessibilityLabel={COLOR_NAMES[color] ?? 'Current colour'}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(color)}
              style={({ pressed }) => [styles.swatch, { borderColor: selected ? colors.textPrimary : 'transparent', opacity: pressed ? 0.7 : 1 }]}
            >
              <View style={[styles.fill, { backgroundColor: color }]}>{selected ? <Icon name="checkmark" size={20} color={readableOn(color)} /> : null}</View>
            </Pressable>
          );
        })}
      </View>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginHorizontal: -4 },
  swatch: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, borderWidth: 2.5, padding: 3 },
  fill: { flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});
