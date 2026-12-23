import React, { useState } from 'react';
import { TextInput } from '@/components/form';
import { Button, Disclosure, Sheet } from '@/components/ui';
import { normalizeMacAddress } from '@/features/ai/services/connectionChecks';
import { CheckResult } from './CheckResult';
import { LocalModelHelp } from './LocalModelHelp';
import type { ConnectionCheck } from './useConnectionCheck';

interface LocalModelSheetProps {
  visible: boolean;
  onClose: () => void;
  address: string;
  check: ConnectionCheck;
  /** Saves the address and tests it. */
  onSave: (address: string) => void;
}

export function LocalModelSheet({ visible, onClose, address, check, onSave }: LocalModelSheetProps) {
  const [draft, setDraft] = useState(address);
  const [error, setError] = useState<string>();

  const submit = () => {
    try {
      onSave(normalizeMacAddress(draft));
    } catch (problem) {
      // `new URL` reports unreadable text in technical words.
      setError(problem instanceof TypeError || !(problem instanceof Error) ? 'Check the address. It should look like 192.168.1.52.' : problem.message);
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Your computer"
      message="Gemma Local runs on a computer at home, so your questions stay on your own network."
      footer={<Button label="Save and test" block loading={check.status === 'checking'} onPress={submit} />}
    >
      <TextInput
        label="Its Wi-Fi address"
        placeholder="192.168.1.52"
        value={draft}
        onChangeText={(text) => {
          setDraft(text);
          setError(undefined);
        }}
        error={error}
        inputMode="url"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <CheckResult check={check} />
      <Disclosure title="How to connect">
        <LocalModelHelp />
      </Disclosure>
    </Sheet>
  );
}
