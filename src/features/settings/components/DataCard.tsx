import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ListRow, RowGroup, Section } from '@/components/ui';
import { Alert } from '@/platform/alert';
import { HAS_BACKUP_FOLDER } from '@/platform/backupFolder';
import { exportBackup } from '../data/exportBackup';
import { STORAGE_PLACE } from '../storagePlace';
import { useRestoreBackup } from '../hooks/useRestoreBackup';
import { DeleteDataSheet } from './DeleteDataSheet';
import { RestoreSheet } from './RestoreSheet';

const FOOTNOTE = HAS_BACKUP_FOLDER
  ? 'CampusIQ keeps a backup of each day for a week on this phone, by itself. Export one before you change phones or delete the app.'
  : `Everything is saved ${STORAGE_PLACE} only. Export it now and then, so you can bring it back after clearing your browser.`;

/** Taking a copy of everything, bringing it back, and removing it. */
export function DataCard() {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const restore = useRestoreBackup();

  const exportAll = async () => {
    try {
      await exportBackup();
    } catch (error) {
      Alert.alert("Couldn't export your data", error instanceof Error ? error.message : 'Try again.');
    }
  };

  const openWelcome = () => {
    if (router.canDismiss()) router.dismissAll();
    router.replace('/(onboarding)/welcome');
  };

  return (
    <Section footnote={FOOTNOTE}>
      <RowGroup>
        <ListRow icon="download-outline" title="Export All Data" onPress={() => void exportAll()} />
        <ListRow icon="refresh-outline" title="Restore a Backup" onPress={() => (HAS_BACKUP_FOLDER ? setRestoring(true) : void restore.fromFile())} />
        <ListRow icon="trash-outline" title="Delete All Data" destructive onPress={() => setDeleting(true)} />
      </RowGroup>
      <RestoreSheet visible={restoring} onClose={() => setRestoring(false)} />
      <DeleteDataSheet visible={deleting} onClose={() => setDeleting(false)} onExport={() => void exportAll()} onDeleted={openWelcome} />
    </Section>
  );
}
