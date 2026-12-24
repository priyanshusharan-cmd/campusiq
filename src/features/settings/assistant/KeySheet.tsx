import React, { useState } from 'react';
import { Linking } from 'react-native';
import { SegmentedControl, SwitchRow, TextInput } from '@/components/form';
import { Button, Sheet } from '@/components/ui';
import { getKeyMismatch, getModel, KEYS, MODELS, PROVIDERS } from '@/features/ai/providers/catalog';
import { checkKey } from '@/features/ai/services/connectionChecks';
import { getApiKey, setApiKey, type KeyProvider } from '@/platform/aiKeys';
import { useSettingsStore } from '@/stores';
import { CheckResult } from './CheckResult';
import { KEY_STORAGE_NOTE } from './keyStorage';
import { useConnectionCheck } from './useConnectionCheck';

interface KeySheetProps {
  provider: KeyProvider;
  visible: boolean;
  onClose: () => void;
  hasKey: boolean;
  enabled: boolean;
  onChangeEnabled: (enabled: boolean) => void;
  /** After a key was saved or removed. */
  onKeyChange: () => void;
}

/** Adds, tests, replaces or removes one key, and picks the model. A saved key is never shown again. */
export function KeySheet({ provider, visible, onClose, hasKey, enabled, onChangeEnabled, onKeyChange }: KeySheetProps) {
  const { name } = PROVIDERS[provider];
  const { page, cost } = KEYS[provider];
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string>();
  const { check, run, reset } = useConnectionCheck(`${name} can't be reached. Check your internet connection and try again.`);
  const aiModels = useSettingsStore((s) => s.aiModels);
  const setAiModel = useSettingsStore((s) => s.setAiModel);
  const models = provider === 'google' ? undefined : MODELS[provider];
  const model = provider === 'google' ? undefined : getModel(provider, aiModels);
  const key = draft.trim();

  const store = async (value: string): Promise<boolean> => {
    try {
      await setApiKey(provider, value);
      onKeyChange();
      return true;
    } catch {
      setError('The key could not be saved. Try again.');
      return false;
    }
  };
  const submit = async () => {
    const problem = key ? getKeyMismatch(provider, key) : hasKey ? undefined : 'Enter your key first.';
    if (problem) return setError(problem);
    if (key && !(await store(key))) return;
    setDraft('');
    await run(async () => checkKey(provider, await getApiKey(provider), model));
  };
  const remove = async () => {
    reset();
    await store('');
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={`${name} key`}
      message={cost}
      footer={
        <>
          <Button label={hasKey && !key ? 'Test connection' : 'Save and test'} block loading={check.status === 'checking'} onPress={() => void submit()} />
          {hasKey ? <Button label="Remove key" variant="danger" block onPress={() => void remove()} /> : null}
        </>
      }
    >
      <Button label="Get a key" icon="open-outline" variant="secondary" size="sm" onPress={() => void Linking.openURL(page)} />
      <TextInput
        label={hasKey ? 'New API key' : 'API key'}
        required={!hasKey}
        placeholder={`Enter your ${name} API key`}
        value={draft}
        onChangeText={(text) => {
          setDraft(text);
          setError(undefined);
        }}
        error={error}
        hint={KEY_STORAGE_NOTE}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
      />
      {models && model && provider !== 'google' ? (
        <SegmentedControl
          label="Model"
          options={models}
          value={model}
          onChange={(value) => {
            setAiModel(provider, value);
            reset();
          }}
          hint={models.find(({ value }) => value === model)?.hint}
        />
      ) : null}
      {hasKey ? <SwitchRow title={`Let ${name} answer`} subtitle="Turn it off to keep the key without using it" value={enabled} onChange={onChangeEnabled} /> : null}
      <CheckResult check={check} />
    </Sheet>
  );
}
