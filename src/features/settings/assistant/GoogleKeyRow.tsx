import React, { useState } from 'react';
import { ListRow } from '@/components/ui';
import type { AssistantMode } from '@/features/ai/assistantModes';
import { describeConnection } from './describeConnection';
import { GoogleKeySheet } from './GoogleKeySheet';
import { useGoogleKey } from './useGoogleKey';

export function GoogleKeyRow({ mode }: { mode: AssistantMode }) {
  const google = useGoogleKey();
  const [open, setOpen] = useState(false);
  const role = mode === 'automatic' || mode === 'google' ? 'In use' : 'Not used';

  return (
    <>
      <ListRow
        icon="key-outline"
        title="Google key"
        subtitle={describeConnection(role, google.check, google.hasKey ? 'key saved' : 'no key yet')}
        subtitleTone={google.check.status === 'failed' ? 'danger' : 'secondary'}
        onPress={() => setOpen(true)}
      />
      <GoogleKeySheet visible={open} onClose={() => setOpen(false)} {...google} />
    </>
  );
}
