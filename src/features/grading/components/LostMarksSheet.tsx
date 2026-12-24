import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Sheet, Text } from '@/components/ui';
import { spacing } from '@/theme';
import { describeLostMarks, type RulesChange } from '../schemeMigration';

interface LostMarksSheetProps {
  visible: boolean;
  losses: RulesChange['losses'];
  onConfirm: () => void;
  onClose: () => void;
}

/** Lists every mark the new rules have no place for, before anything is saved. */
export function LostMarksSheet({ visible, losses, onConfirm, onClose }: LostMarksSheetProps) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Some Marks Don't Fit"
      message="Saving these rules removes the marks below. All your other marks stay."
      footer={
        <>
          <Button label="Go Back and Change the Rules" block onPress={onClose} />
          <Button label="Save and Remove These Marks" variant="danger" block onPress={onConfirm} />
        </>
      }
    >
      <View style={styles.subjects}>
        {losses.map(({ subjectName, lost }) => (
          <View key={subjectName}>
            <Text variant="bodySemiBold">{subjectName}</Text>
            {lost.map((mark) => (
              <Text key={mark.test} tone="secondary">
                {describeLostMarks(mark)}
              </Text>
            ))}
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  subjects: { gap: spacing.md },
});
