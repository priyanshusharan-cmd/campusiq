import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SubjectTile } from '@/components/subject';
import { ListRow, RowGroup } from '@/components/ui';
import type { ID } from '@/types';
import { describeClass, describeClassDay, describeSubject, type SubjectClasses } from '../classList';
import { formatTimeRange } from '@/lib/classTime';

interface SubjectClassesCardProps extends SubjectClasses {
  onEdit: (entryId: ID) => void;
}

/** One subject with all its classes. */
export function SubjectClassesCard({ subject, classes, onEdit }: SubjectClassesCardProps) {
  const { name, code, color, icon } = subject;
  return (
    <RowGroup>
      <ListRow title={name} subtitle={describeSubject({ subject, classes })} leading={<SubjectTile name={name} code={code} color={color} icon={icon} />} />
      {classes.map((entry) => (
        <ListRow key={entry.id} leading={<View style={styles.indent} />} title={describeClassDay(entry)} subtitle={describeClass(entry)} accessibilityHint={`${formatTimeRange(entry)}. Edits this class`} onPress={() => onEdit(entry.id)} />
      ))}
    </RowGroup>
  );
}

const styles = StyleSheet.create({
  /** Lines the classes up with the subject's name. */
  indent: { width: 40 },
});
