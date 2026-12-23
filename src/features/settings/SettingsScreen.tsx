import { useRouter } from 'expo-router';
import React from 'react';
import { ListRow, RowGroup, Screen } from '@/components/ui';
import { useAssistantMode } from '@/features/ai/hooks/useAssistantMode';
import { spacing } from '@/theme';
import { AppearanceCard } from './components/AppearanceCard';
import { DataCard } from './components/DataCard';
import { DeviceCards } from './components/DeviceCards';

export function SettingsScreen() {
  const router = useRouter();
  const { mode } = useAssistantMode();

  return (
    <Screen title="Settings" contentStyle={{ gap: spacing.lg }}>
      <AppearanceCard />
      <RowGroup>
        <ListRow icon="chatbubble-ellipses-outline" title="Gemma AI" value={mode.label} onPress={() => router.push('/settings/assistant')} />
      </RowGroup>
      <DeviceCards />
      <DataCard />
    </Screen>
  );
}
