import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { RadioRows } from '@/components/form/RadioRows';
import { Button, Icon, PressableScale, Sheet, Text } from '@/components/ui';
import type { AiProviderId } from '@/lib/aiProviders';
import { spacing, useTheme } from '@/theme';
import type { useAiProviders } from '../hooks/useAiProviders';
import { PROVIDERS } from '../providers/catalog';

type Answerer = AiProviderId | 'none';

const WITHOUT_AI = { value: 'none' as const, label: 'Without AI', description: 'Classes, attendance and grades, from your saved data' };

/** Shows who answers first, and changes it. */
export function AnswererButton({ choices, setChoices, isSetUp, ready }: ReturnType<typeof useAiProviders>) {
  const { colors } = useTheme();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const first = ready.at(0);
  const label = first ? PROVIDERS[first].name : WITHOUT_AI.label;

  const choose = (answerer: Answerer) => {
    setOpen(false);
    if (answerer === 'none') setChoices(choices.map(({ id }) => ({ id, enabled: false })));
    else setChoices([{ id: answerer, enabled: true }, ...choices.filter(({ id }) => id !== answerer)]);
  };
  const options = choices.filter(({ id }) => isSetUp(id)).map(({ id }) => ({ value: id, label: PROVIDERS[id].name, description: `Sends your question to ${PROVIDERS[id].company}` }));

  return (
    <>
      <PressableScale accessibilityLabel={`${label} answers. Change`} onPress={() => setOpen(true)} hitSlop={4} style={[styles.button, { backgroundColor: colors.primarySoft }]}>
        <Text variant="buttonSmall" color={colors.onPrimarySoft}>
          {label}
        </Text>
        <Icon name="chevron-down" size={16} color={colors.onPrimarySoft} />
      </PressableScale>
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Who Answers First?"
        footer={
          <Button
            label={options.length > 0 ? 'AI Settings' : 'Add an AI Key'}
            variant="secondary"
            block
            onPress={() => {
              setOpen(false);
              router.push('/settings/assistant');
            }}
          />
        }
      >
        <RadioRows<Answerer> label="Who Answers First" options={[...options, WITHOUT_AI]} value={first ?? 'none'} onChange={choose} />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36, paddingHorizontal: spacing.md, borderRadius: 999 },
});
