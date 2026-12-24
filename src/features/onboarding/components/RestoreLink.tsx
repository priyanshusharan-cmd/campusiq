import { useRouter } from 'expo-router';
import React from 'react';
import { Button } from '@/components/ui';
import { useRestoreBackup } from '@/features/settings/hooks/useRestoreBackup';

/** For a student who used CampusIQ on another device. */
export function RestoreLink() {
  const router = useRouter();
  const restore = useRestoreBackup(() => router.replace('/(tabs)'));
  return <Button label="Restore a Backup" variant="secondary" size="sm" onPress={() => void restore.fromFile()} />;
}
