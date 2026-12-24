import React from 'react';
import { StyleSheet, View } from 'react-native';
import { NumberField, TextInput } from '@/components/form';
import { Button, Sheet } from '@/components/ui';
import { spacing } from '@/theme';
import { MAX_POINTS, type ScaleRow } from '../gradeScale';

interface GradeSheetProps {
  /** The grade being edited. Null closes the sheet. */
  row: ScaleRow | null;
  onChange: (row: ScaleRow) => void;
  /** Left out while the scale has no grade to spare. */
  onRemove?: () => void;
  onClose: () => void;
}

const LONGEST_GRADE = 3;

export function GradeSheet({ row, onChange, onRemove, onClose }: GradeSheetProps) {
  return (
    <Sheet
      visible={row !== null}
      onClose={onClose}
      title={row?.letter ? `Grade ${row.letter}` : 'New grade'}
      footer={
        <View style={styles.buttons}>
          {onRemove ? <Button label="Remove" variant="danger" onPress={onRemove} style={styles.button} /> : null}
          <Button label="Done" onPress={onClose} style={styles.button} />
        </View>
      }
    >
      {row ? (
        <View style={styles.fields}>
          <TextInput label="Grade" required placeholder="Enter grade" value={row.letter} onChangeText={(letter) => onChange({ ...row, letter })} maxLength={LONGEST_GRADE} autoCapitalize="characters" autoCorrect={false} />
          <NumberField label="Grade points" required value={row.points} onChange={(points) => onChange({ ...row, points })} max={MAX_POINTS} decimals={1} />
          <NumberField label="Starts at" required suffix="marks" hint="Out of 100." value={row.minMarks} onChange={(minMarks) => onChange({ ...row, minMarks })} max={100} decimals={2} />
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.lg },
  buttons: { flexDirection: 'row', gap: 10 },
  button: { flex: 1 },
});
