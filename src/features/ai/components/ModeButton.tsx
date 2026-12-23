import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Icon, PressableScale, Sheet, Text } from '@/components/ui';
import { RadioRows } from '@/features/settings/components/RadioRows';
import { MIN_TOUCH, useTheme } from '@/theme';
import { ASSISTANT_MODES } from '../assistantModes';
import { useAssistantMode } from '../hooks/useAssistantMode';

/** Shows which model answers, and changes it. */
export function ModeButton() {
  const { colors } = useTheme();
  const router = useRouter();
  const { mode, setMode } = useAssistantMode();
  const [open, setOpen] = useState(false);

  return (
    <>
      <PressableScale accessibilityLabel={`Answers come from ${mode.label}. Change`} onPress={() => setOpen(true)} style={styles.button}>
        <Text variant="smallSemiBold" tone="accent">
          {mode.label}
        </Text>
        <Icon name="chevron-down" size={16} color={colors.primary} />
      </PressableScale>
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Who answers?"
        footer={
          <Button
            label="Set up Gemma"
            variant="secondary"
            block
            onPress={() => {
              setOpen(false);
              router.push('/settings/assistant');
            }}
          />
        }
      >
        <RadioRows
          label="Who answers"
          options={ASSISTANT_MODES}
          value={mode.value}
          onChange={(value) => {
            setMode(value);
            setOpen(false);
          }}
        />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: MIN_TOUCH },
});
