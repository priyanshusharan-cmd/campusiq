import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Icon, Sheet, Text } from '@/components/ui';
import { spacing, useTheme } from '@/theme';
import { afterSheetCloses } from '@/utils/afterSheetCloses';
import { Alert } from '@/platform/alert';
import { confirmAction } from '@/utils/confirm';
import { deleteAllData } from '../data/deleteAllData';
import { describeSavedData, getSavedData } from '../data/savedData';
import { STORAGE_PLACE } from '../storagePlace';

interface DeleteDataSheetProps {
  visible: boolean;
  onClose: () => void;
  onExport: () => void;
  onDeleted: () => void;
}

/** Lists what goes before it goes, and asks once more. */
export function DeleteDataSheet({ visible, onClose, onExport, onDeleted }: DeleteDataSheetProps) {
  const { colors } = useTheme();

  const confirmDelete = async () => {
    onClose();
    await afterSheetCloses();
    const confirmed = await confirmAction({
      title: 'Delete everything?',
      message: "This can't be undone.",
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!confirmed) return;
    const leftovers = await deleteAllData();
    onDeleted();
    if (leftovers.length > 0) Alert.alert('Almost everything is deleted', `CampusIQ couldn't remove ${leftovers.join(' and ')}. Uninstall the app to remove the rest.`);
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Delete all data"
      message={`This removes everything CampusIQ has saved ${STORAGE_PLACE}:`}
      footer={
        <>
          <Button label="Export a copy first" variant="secondary" block onPress={onExport} />
          <Button label="Delete everything" variant="danger" block onPress={() => void confirmDelete()} />
        </>
      }
    >
      <View style={styles.list}>
        {visible
          ? describeSavedData(getSavedData()).map((line) => (
              <View key={line} style={styles.line}>
                <Icon name="close" size={18} color={colors.danger} />
                <Text style={styles.text}>{line}</Text>
              </View>
            ))
          : null}
      </View>
      <Text variant="small" tone="secondary">
        An export is a copy to read. CampusIQ can&apos;t load it back in. Files you exported and anything you sent to an AI provider are not affected.
      </Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  line: { flexDirection: 'row', gap: spacing.sm },
  text: { flex: 1 },
});
