import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SubjectTile } from '@/components/subject';
import { ListRow, Sheet } from '@/components/ui';
import { spacing } from '@/theme';
import type { SubjectNeeds } from '../subjectNeeds';
import { describeStanding } from '../gradeWords';

interface SubjectPickerSheetProps {
  visible: boolean;
  onClose: () => void;
  subjects: readonly SubjectNeeds[];
  onPick: (subjectId: string) => void;
}

/** Asks which subject the student has new marks for. */
export function SubjectPickerSheet({ visible, onClose, subjects, onPick }: SubjectPickerSheetProps) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Add marks" message="Which subject are they for?">
      <View style={styles.rows}>
        {subjects.map((needs) => (
          <ListRow
            key={needs.subject.id}
            leading={<SubjectTile name={needs.subject.name} code={needs.subject.code} color={needs.subject.color} icon={needs.subject.icon} />}
            title={needs.subject.name}
            subtitle={describeStanding(needs)}
            onPress={() => {
              onClose();
              onPick(needs.subject.id);
            }}
          />
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  /** Lines the rows up with the title, as each row brings its own padding. */
  rows: { marginHorizontal: -spacing.lg },
});
