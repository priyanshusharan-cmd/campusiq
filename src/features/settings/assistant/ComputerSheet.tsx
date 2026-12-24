import React, { useState } from 'react';
import { SwitchRow, TextInput } from '@/components/form';
import { Button, Disclosure, Sheet } from '@/components/ui';
import { normalizeAddress } from '@/features/ai/providers/computer';
import { checkComputer } from '@/features/ai/services/connectionChecks';
import { useSettingsStore } from '@/stores';
import { CheckResult } from './CheckResult';
import { LocalModelHelp } from './LocalModelHelp';
import { useConnectionCheck } from './useConnectionCheck';

interface ComputerSheetProps {
  visible: boolean;
  onClose: () => void;
  enabled: boolean;
  onChangeEnabled: (enabled: boolean) => void;
}

/** Connects a computer at home that runs Gemma with Ollama. */
export function ComputerSheet({ visible, onClose, enabled, onChangeEnabled }: ComputerSheetProps) {
  const address = useSettingsStore((s) => s.macOllamaUrl);
  const setAddress = useSettingsStore((s) => s.setMacOllamaUrl);
  const [draft, setDraft] = useState(address);
  const [error, setError] = useState<string>();
  const { check, run, reset } = useConnectionCheck("Your computer can't be reached. Check the address, that both devices use the same Wi-Fi, and that Ollama is running.");

  const submit = () => {
    try {
      const next = normalizeAddress(draft);
      setAddress(next);
      setDraft(next);
      void run(() => checkComputer(next));
    } catch (problem) {
      // `new URL` reports unreadable text in technical words.
      setError(problem instanceof TypeError || !(problem instanceof Error) ? 'Check the address. It should look like 192.168.1.52.' : problem.message);
    }
  };
  const disconnect = () => {
    setAddress('');
    setDraft('');
    reset();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Your computer"
      message="Gemma runs on a computer at home, so your questions stay on your own network."
      footer={
        <>
          <Button label="Save and test" block loading={check.status === 'checking'} onPress={submit} />
          {address ? <Button label="Disconnect" variant="secondary" block onPress={disconnect} /> : null}
        </>
      }
    >
      <TextInput
        label="Wi-Fi address"
        required
        placeholder="Enter IP address, such as 192.168.1.52"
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
      {address ? <SwitchRow title="Let your computer answer" subtitle="Turn it off to keep the address without using it" value={enabled} onChange={onChangeEnabled} /> : null}
      <CheckResult check={check} />
      <Disclosure title="How to connect">
        <LocalModelHelp />
      </Disclosure>
    </Sheet>
  );
}
