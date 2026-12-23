import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ListRow, RowGroup, Section, showToast } from '@/components/ui';
import { Alert } from '@/platform/alert';
import { exportBackup } from '../data/exportBackup';
import { STORAGE_PLACE } from '../storagePlace';
import { DeleteDataSheet } from './DeleteDataSheet';

/** Taking a copy of everything, and removing it. */
export function DataCard() {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const exportAll = async () => {
    try {
      await exportBackup();
      showToast('Export ready');
    } catch (error) {
      Alert.alert("Couldn't export your data", error instanceof Error ? error.message : 'Try again.');
    }
  };

  const openWelcome = () => {
    if (router.canDismiss()) router.dismissAll();
    router.replace('/(onboarding)/welcome');
  };

  return (
    <Section footnote={`Everything is saved ${STORAGE_PLACE} only. An export is a copy to keep; CampusIQ can't load it back in yet.`}>
      <RowGroup>
        <ListRow icon="download-outline" title="Export all data" onPress={() => void exportAll()} />
        <ListRow icon="trash-outline" title="Delete all data" destructive onPress={() => setDeleting(true)} />
      </RowGroup>
      <DeleteDataSheet visible={deleting} onClose={() => setDeleting(false)} onExport={() => void exportAll()} onDeleted={openWelcome} />
    </Section>
  );
}
