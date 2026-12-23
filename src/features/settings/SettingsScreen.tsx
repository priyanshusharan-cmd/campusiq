import { useRouter } from 'expo-router';
import React from 'react';
import { ListRow, RowGroup, Screen } from '@/components/ui';
import { useAiProviders } from '@/features/ai/hooks/useAiProviders';
import { PROVIDERS } from '@/features/ai/providers/catalog';
import { spacing } from '@/theme';
import { AppearanceCard } from './components/AppearanceCard';
import { DataCard } from './components/DataCard';
import { DeviceCards } from './components/DeviceCards';

export function SettingsScreen() {
  const router = useRouter();
  const { ready } = useAiProviders();

  return (
    <Screen title="Settings" contentStyle={{ gap: spacing.lg }}>
      <AppearanceCard />
      <RowGroup>
        <ListRow icon="chatbubble-ellipses-outline" title="AI assistant" value={ready.length > 0 ? PROVIDERS[ready[0]].name : 'Not set up'} onPress={() => router.push('/settings/assistant')} />
      </RowGroup>
      <DeviceCards />
      <DataCard />
    </Screen>
  );
}
