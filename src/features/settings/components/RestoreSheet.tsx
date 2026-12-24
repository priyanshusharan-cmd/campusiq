import React from 'react';
import { ListRow, RowGroup, Sheet, Text } from '@/components/ui';
import { formatDate, getTodayString } from '@/lib/dateUtils';
import { afterSheetCloses } from '@/utils/afterSheetCloses';
import { describeRecords } from '../data/restoreBackup';
import { useAutomaticCopies } from '../hooks/useAutomaticCopies';
import { useRestoreBackup } from '../hooks/useRestoreBackup';

interface RestoreSheetProps {
  visible: boolean;
  onClose: () => void;
}

/** The copies CampusIQ made by itself, and the choice of a file from somewhere else. */
export function RestoreSheet({ visible, onClose }: RestoreSheetProps) {
  const copies = useAutomaticCopies(visible);
  const restore = useRestoreBackup();
  const choose = async (action: () => Promise<void>) => {
    onClose();
    await afterSheetCloses();
    await action();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Restore a Backup" message="You can check what is in it before anything is replaced.">
      <RowGroup>
        {(copies ?? []).map(({ name, date, backup }) => (
          <ListRow key={name} icon="time-outline" title={date === getTodayString() ? 'Today' : formatDate(date)} subtitle={describeRecords(backup)} onPress={() => void choose(() => restore.fromCopy(backup))} />
        ))}
        <ListRow icon="document-text-outline" title="Choose a File" subtitle="A backup you exported" onPress={() => void choose(restore.fromFile)} />
      </RowGroup>
      {copies?.length === 0 ? (
        <Text variant="small" tone="secondary">
          CampusIQ hasn&apos;t made a copy yet. It makes one when you leave the app.
        </Text>
      ) : null}
    </Sheet>
  );
}
