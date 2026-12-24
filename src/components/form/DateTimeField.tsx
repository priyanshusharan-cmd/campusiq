import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme';
import { toDate, toShown, toStored, type DateTimeFieldProps } from './dateTimeValue';
import { FieldFrame, fieldStyles } from './FieldFrame';

/** Opens the platform's own date or time picker. */
export function DateTimeField({ mode, label, value, onChange, min, max, isNarrow, ...frame }: DateTimeFieldProps) {
  const { colors, isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const picker = {
    mode,
    value: toDate(mode, value) ?? new Date(),
    minimumDate: min ? (toDate('date', min) ?? undefined) : undefined,
    maximumDate: max ? (toDate('date', max) ?? undefined) : undefined,
  };

  return (
    <FieldFrame label={label} {...frame}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}${frame.required ? ', required' : ''}, ${value ? toShown(mode, value) : 'not set'}`}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
        style={({ pressed }) => [fieldStyles.box, { backgroundColor: pressed ? colors.surfacePressed : colors.surface, borderColor: frame.error ? colors.danger : colors.border }]}
      >
        <Text style={styles.value} tone={value ? 'primary' : 'tertiary'} numberOfLines={1}>
          {value ? toShown(mode, value, isNarrow) : mode === 'date' ? 'Choose a date' : 'Choose a time'}
        </Text>
        <Icon name={mode === 'date' ? 'calendar-outline' : 'time-outline'} size={20} />
      </Pressable>

      {Platform.OS === 'android' && open ? (
        <DateTimePicker
          {...picker}
          onValueChange={(_event, date) => {
            setOpen(false);
            onChange(toStored(mode, date));
          }}
          onDismiss={() => setOpen(false)}
        />
      ) : null}
      {Platform.OS === 'ios' ? (
        <Sheet
          visible={open}
          onClose={() => setOpen(false)}
          title={label}
          footer={
            <Button
              label="Done"
              block
              onPress={() => {
                if (!value) onChange(toStored(mode, picker.value));
                setOpen(false);
              }}
            />
          }
        >
          <DateTimePicker
            {...picker}
            display={mode === 'date' ? 'inline' : 'spinner'}
            accentColor={colors.primary}
            themeVariant={isDark ? 'dark' : 'light'}
            onValueChange={(_event, date) => onChange(toStored(mode, date))}
          />
        </Sheet>
      ) : null}
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  value: { flex: 1 },
});
