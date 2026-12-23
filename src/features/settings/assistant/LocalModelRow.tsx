import React, { useState } from 'react';
import { ListRow } from '@/components/ui';
import type { AssistantMode } from '@/features/ai/assistantModes';
import { checkMacConnection } from '@/features/ai/services/connectionChecks';
import { useSettingsStore } from '@/stores';
import { describeConnection } from './describeConnection';
import { LocalModelSheet } from './LocalModelSheet';
import { useConnectionCheck } from './useConnectionCheck';

const ROLES: Record<AssistantMode, string> = { automatic: 'Backup', google: 'Not used', mac: 'In use', offline: 'Not used' };

export function LocalModelRow({ mode }: { mode: AssistantMode }) {
  const address = useSettingsStore((s) => s.macOllamaUrl);
  const setAddress = useSettingsStore((s) => s.setMacOllamaUrl);
  const [open, setOpen] = useState(false);
  const { check, run } = useConnectionCheck('Could not reach your computer. Check the address, that both devices use the same Wi-Fi, and that Ollama is running.');

  return (
    <>
      <ListRow
        icon="desktop-outline"
        title="Your computer"
        subtitle={describeConnection(ROLES[mode], check, address ? 'not tested' : 'not connected')}
        subtitleTone={check.status === 'failed' ? 'danger' : 'secondary'}
        onPress={() => setOpen(true)}
      />
      <LocalModelSheet
        key={address}
        visible={open}
        onClose={() => setOpen(false)}
        address={address}
        check={check}
        onSave={(next) => {
          setAddress(next);
          void run(() => checkMacConnection(next));
        }}
      />
    </>
  );
}
