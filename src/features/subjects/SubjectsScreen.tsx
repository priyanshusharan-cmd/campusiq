import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActionMenu, Button, EmptyState, IconButton, RowGroup, Screen, showToast, type MenuAction } from '@/components/ui';
import { useSheetItem } from '@/features/attendance/hooks/useSheetItem';
import { exportSubjects } from '@/features/transfer';
import { useActiveSubjects, useProfileStore } from '@/stores';
import { SubjectMenu } from './components/SubjectMenu';
import { SubjectRow } from './components/SubjectRow';
import { countOf } from './subjectData';

async function shareSubjects() {
  const result = await exportSubjects();
  if (result.status !== 'cancelled') showToast(result.message);
}

/** This semester's subjects. */
export default function SubjectsScreen() {
  const router = useRouter();
  const subjects = useActiveSubjects();
  const semester = useProfileStore((s) => s.profile?.currentSemester) || 1;
  const [menuOpen, setMenuOpen] = useState(false);
  const selected = useSheetItem<string>();
  const selectedSubject = subjects.find((subject) => subject.id === selected.item);
  const credits = subjects.reduce((total, subject) => total + subject.credits, 0);
  const addSubject = () => router.push('/create-subject');

  const fileActions: MenuAction[] = [
    { label: 'Import subjects', description: 'From your college list or a file', icon: 'download-outline', onPress: () => router.push('/import-subjects') },
    { label: 'Export subjects', description: 'As a file your classmates can import', icon: 'share-outline', disabled: subjects.length === 0, onPress: shareSubjects },
  ];

  return (
    <Screen
      title="Subjects"
      subtitle={subjects.length > 0 ? `Semester ${semester}, ${countOf(credits, 'credit')}` : `Semester ${semester}`}
      actions={
        <>
          {subjects.length > 0 ? <Button label="Add" accessibilityHint="Adds a subject" size="sm" onPress={addSubject} style={styles.centred} /> : null}
          <IconButton icon="ellipsis-horizontal" label="Import or export" onPress={() => setMenuOpen(true)} />
        </>
      }
    >
      {subjects.length > 0 ? (
        <RowGroup>
          {subjects.map((subject) => (
            <SubjectRow
              key={subject.id}
              subject={subject}
              onPress={() => router.push({ pathname: '/attendance/[id]', params: { id: subject.id, tab: 'overview' } })}
              onOpenMenu={() => selected.open(subject.id)}
            />
          ))}
        </RowGroup>
      ) : (
        <View>
          <EmptyState
            icon="book-outline"
            title="Add your subjects"
            message="Your timetable, attendance and grades are all built on them."
            action={{ label: 'Add a subject', onPress: addSubject }}
          />
          <Button label="Import a ready-made list" variant="secondary" onPress={() => router.push('/import-subjects')} style={styles.centred} />
        </View>
      )}
      <ActionMenu visible={menuOpen} onClose={() => setMenuOpen(false)} title="Import or export" actions={fileActions} />
      {selectedSubject ? <SubjectMenu subject={selectedSubject} visible={selected.isOpen} onClose={selected.close} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  centred: { alignSelf: 'center' },
});
