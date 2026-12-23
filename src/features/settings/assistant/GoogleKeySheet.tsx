import React, { useState } from 'react';
import { Linking } from 'react-native';
import { TextInput } from '@/components/form';
import { Button, Sheet } from '@/components/ui';
import { CheckResult } from './CheckResult';
import { KEY_STORAGE_NOTE } from './keyStorage';
import type { useGoogleKey } from './useGoogleKey';

type GoogleKeySheetProps = ReturnType<typeof useGoogleKey> & {
  visible: boolean;
  onClose: () => void;
};

const KEY_PAGE = 'https://aistudio.google.com/apikey';

/** Adds, tests, replaces or removes the key. A saved key is never shown again. */
export function GoogleKeySheet({ visible, onClose, hasKey, check, save, test }: GoogleKeySheetProps) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string>();
  const key = draft.trim();

  const submit = async () => {
    if (!key && !hasKey) return setError('Paste your key first.');
    try {
      if (key) await save(key);
      setDraft('');
      await test();
    } catch {
      setError('The key could not be saved. Try again.');
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Google key"
      message="Gemma Cloud needs a free key from Google AI Studio."
      footer={
        <>
          <Button label={hasKey && !key ? 'Test connection' : 'Save and test'} block loading={check.status === 'checking'} onPress={() => void submit()} />
          {hasKey ? <Button label="Remove key" variant="quiet" block onPress={() => void save('')} /> : null}
        </>
      }
    >
      <Button label="Get a key" icon="open-outline" variant="secondary" size="sm" onPress={() => void Linking.openURL(KEY_PAGE)} />
      <TextInput
        label={hasKey ? 'Replace the saved key' : 'Paste it here'}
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
      <CheckResult check={check} />
    </Sheet>
  );
}
