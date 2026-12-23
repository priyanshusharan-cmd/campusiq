import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet } from 'react-native';
import { ActionMenu, Button, Card, Icon, ListRow, RowGroup, Section, Text, type MenuAction } from '@/components/ui';
import { describeClass, describeClassDay, groupClassesBySubject } from '@/features/classes/classList';
import { deleteClass } from '@/features/classes/deleteClass';
import { useTimetableStore } from '@/stores';
import { spacing } from '@/theme';
import type { Subject, TimetableEntry } from '@/types';
import { useSheetItem } from '../hooks/useSheetItem';

/** When this subject takes place, each with a menu to edit or delete it. */
export function ScheduledClasses({ subject }: { subject: Subject }) {
  const router = useRouter();
  const entries = useTimetableStore((s) => s.entries);
  const selected = useSheetItem<TimetableEntry>();
  const [{ classes }] = groupClassesBySubject([subject], entries);

  const getActions = (id: string): MenuAction[] => [
    { label: 'Edit class', icon: 'create-outline', onPress: () => router.push({ pathname: '/create-class', params: { editId: id } }) },
    { label: 'Delete class', icon: 'trash-outline', destructive: true, onPress: () => deleteClass(id) },
  ];
  const addClass = () => router.push({ pathname: '/create-class', params: { subjectId: subject.id } });

  return (
    <Section title="Classes" action={classes.length > 0 ? { label: 'Add', onPress: addClass } : undefined}>
      {classes.length > 0 ? (
        <RowGroup>
          {classes.map((entry) => (
            <ListRow
              key={entry.id}
              title={describeClassDay(entry)}
              subtitle={describeClass(entry)}
              trailing={<Icon name="ellipsis-horizontal" />}
              accessibilityHint="Edit or delete this class"
              onPress={() => selected.open(entry)}
            />
          ))}
        </RowGroup>
      ) : (
        <Card style={styles.empty}>
          <Text tone="secondary">Say when this subject takes place, and its attendance is counted for you.</Text>
          <Button label="Add a class" block onPress={addClass} />
        </Card>
      )}
      {selected.item ? (
        <ActionMenu
          visible={selected.isOpen}
          onClose={selected.close}
          title={describeClassDay(selected.item)}
          message={describeClass(selected.item)}
          actions={getActions(selected.item.id)}
        />
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  empty: { gap: spacing.lg },
});
