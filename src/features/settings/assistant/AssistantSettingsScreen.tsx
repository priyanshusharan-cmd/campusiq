import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { SwitchRow } from '@/components/form';
import { Disclosure, RowGroup, Screen, Section, Text } from '@/components/ui';
import { useAiProviders } from '@/features/ai/hooks/useAiProviders';
import { getModel, MODELS } from '@/features/ai/providers/catalog';
import { moveProvider, type AiProviderId } from '@/lib/aiProviders';
import type { KeyProvider } from '@/platform/aiKeys';
import { useSettingsStore } from '@/stores';
import { spacing } from '@/theme';
import { ComputerSheet } from './ComputerSheet';
import { KeySheet } from './KeySheet';
import { ProviderRow } from './ProviderRow';

const KEY_PROVIDERS: readonly KeyProvider[] = ['google', 'claude', 'openai'];

/** The student's own AI keys, and the order in which they are asked. */
export function AssistantSettingsScreen() {
  const { choices, setChoices, isSetUp, ready, refresh } = useAiProviders();
  const aiModels = useSettingsStore((s) => s.aiModels);
  const basicOfflineHelp = useSettingsStore((s) => s.basicOfflineHelp);
  const toggleBasicOfflineHelp = useSettingsStore((s) => s.toggleBasicOfflineHelp);
  const [open, setOpen] = useState<AiProviderId | null>(null);

  const isEnabled = (id: AiProviderId) => choices.some((choice) => choice.id === id && choice.enabled);
  const setEnabled = (id: AiProviderId) => (enabled: boolean) => setChoices(choices.map((choice) => (choice.id === id ? { id, enabled } : choice)));
  const describe = (id: AiProviderId): string => {
    if (!isSetUp(id)) return id === 'computer' ? 'not connected' : 'no key yet';
    if (!isEnabled(id)) return 'turned off';
    if (id === 'google' || id === 'computer') return id === 'google' ? 'free key' : 'connected';
    const model = getModel(id, aiModels);
    return MODELS[id].find(({ value }) => value === model)?.label ?? model;
  };

  return (
    <Screen title="AI assistant" contentStyle={styles.cards}>
      <Section title="Who answers" footnote="The first one is asked. If it's busy or can't answer, the next one is asked.">
        <RowGroup>
          {choices.map(({ id }, index) => (
            <ProviderRow
              key={id}
              id={id}
              place={ready.includes(id) ? ready.indexOf(id) + 1 : undefined}
              status={describe(id)}
              onOpen={() => setOpen(id)}
              canMove={{ up: index > 0, down: index < choices.length - 1 }}
              onMove={(by) => setChoices(moveProvider(choices, id, by))}
            />
          ))}
        </RowGroup>
      </Section>
      <RowGroup>
        <SwitchRow
          icon="calculator-outline"
          title="Basic offline help"
          subtitle="Simple answers from your saved data when no AI can answer"
          value={basicOfflineHelp}
          onChange={toggleBasicOfflineHelp}
        />
      </RowGroup>
      <RowGroup>
        <Disclosure title="What gets shared?">
          <Text tone="secondary">A question sends your words, the recent chat, a summary of your subjects, attendance and grades, and any photo you attach. It goes straight to the AI that answers: Google, Anthropic, OpenAI or your own computer.</Text>
          <Text tone="secondary">If the first one can&apos;t answer, the same goes to the next one. Turn off or remove those you don&apos;t want to use.</Text>
          <Text tone="secondary">Adding a timetable or marksheet from a photo sends only the photo and the names of your saved subjects or results.</Text>
          <Text tone="secondary">Each key is only ever sent to the company it belongs to. Basic offline help sends nothing.</Text>
        </Disclosure>
      </RowGroup>
      {KEY_PROVIDERS.map((id) => (
        <KeySheet key={id} provider={id} visible={open === id} onClose={() => setOpen(null)} hasKey={isSetUp(id)} enabled={isEnabled(id)} onChangeEnabled={setEnabled(id)} onKeyChange={() => void refresh()} />
      ))}
      <ComputerSheet visible={open === 'computer'} onClose={() => setOpen(null)} enabled={isEnabled('computer')} onChangeEnabled={setEnabled('computer')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  cards: { gap: spacing.lg },
});
