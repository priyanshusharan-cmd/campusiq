import { showToast } from '@/components/ui';
import { Alert } from '@/platform/alert';
import { restoreBackup } from '../data/restoreBackup';

/** Restores a backup and says how it went. `onRestored` runs only when the data was replaced. */
export function useRestoreBackup(onRestored?: () => void) {
  return async () => {
    const result = await restoreBackup();
    if (result.status === 'failed') Alert.alert("Couldn't restore the backup", result.message);
    if (result.status !== 'done') return;
    onRestored?.();
    showToast('Backup restored', { label: 'Undo', onPress: result.undo });
  };
}
