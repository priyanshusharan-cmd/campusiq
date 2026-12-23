import React from 'react';
import { StyleSheet } from 'react-native';
import { SwitchRow } from '@/components/form';
import { Card, Disclosure, RowGroup, Screen, Text } from '@/components/ui';
import { ASSISTANT_MODES } from '@/features/ai/assistantModes';
import { useAssistantMode } from '@/features/ai/hooks/useAssistantMode';
import { useSettingsStore } from '@/stores';
import { spacing } from '@/theme';
import { RadioRows } from '../components/RadioRows';
import { GoogleKeyRow } from './GoogleKeyRow';
import { LocalModelRow } from './LocalModelRow';

export function AssistantSettingsScreen() {
  const { mode, setMode } = useAssistantMode();
  const basicOfflineHelp = useSettingsStore((s) => s.basicOfflineHelp);
  const toggleBasicOfflineHelp = useSettingsStore((s) => s.toggleBasicOfflineHelp);

  return (
    <Screen title="Gemma AI" contentStyle={styles.cards}>
      <Card padding={0} style={styles.modes}>
        <RadioRows label="Who answers" options={ASSISTANT_MODES} value={mode.value} onChange={setMode} />
      </Card>
      <RowGroup>
        <GoogleKeyRow mode={mode.value} />
        <LocalModelRow mode={mode.value} />
        <SwitchRow
          icon="calculator-outline"
          title="Basic offline help"
          subtitle="When Gemma can't be reached"
          value={basicOfflineHelp}
          onChange={toggleBasicOfflineHelp}
          // Without AI there is nothing else left to answer.
          disabled={mode.value === 'offline'}
        />
      </RowGroup>
      <RowGroup>
        <Disclosure title="What gets shared?">
          <Text tone="secondary">Gemma Cloud sends your question, the recent chat, a summary of your subjects, attendance and grades, and any photo you attach to Google.</Text>
          <Text tone="secondary">Gemma Local sends the same to your own computer. Your Google key is never sent there.</Text>
          <Text tone="secondary">Automatic tries Google first. If that fails, the same request goes to your computer.</Text>
          <Text tone="secondary">Basic offline help never sends anything. It can't read photos.</Text>
        </Disclosure>
      </RowGroup>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cards: { gap: spacing.lg },
  modes: { paddingHorizontal: spacing.lg },
});
