import { showToast } from '@/components/ui';
import { Alert } from '@/platform/alert';
import type { Backup } from '../data/backupFile';
import { restoreBackup, restoreFile, type RestoreResult } from '../data/restoreBackup';

/** Restores a backup and says how it went. `onRestored` runs only when the data was replaced. */
export function useRestoreBackup(onRestored?: () => void) {
  const finish = (result: RestoreResult) => {
    if (result.status === 'failed') Alert.alert("Couldn't restore the backup", result.message);
    if (result.status !== 'done') return;
    onRestored?.();
    showToast('Backup restored', { label: 'Undo', onPress: result.undo });
  };
  return {
    fromFile: async () => finish(await restoreFile()),
    fromCopy: async (backup: Backup) => finish(await restoreBackup(backup)),
  };
}
