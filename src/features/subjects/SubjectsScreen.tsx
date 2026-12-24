import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActionMenu, AddButton, EmptyState, RowGroup, Screen, showToast, type MenuAction } from '@/components/ui';
import { useSheetItem } from '@/hooks/useSheetItem';
import { exportSubjects } from '@/features/transfer';
import { useActiveSubjects, useProfileStore } from '@/stores';
import { SubjectMenu } from './components/SubjectMenu';
import { SubjectRow } from './components/SubjectRow';
import { countOf } from '@/lib/subjectData';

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

  const addActions: MenuAction[] = [
    { label: 'Add a Subject', icon: 'add-outline', onPress: addSubject },
    { label: 'Import Subjects', description: 'From your college list or a file', icon: 'download-outline', onPress: () => router.push('/import-subjects') },
    { label: 'Export Subjects', description: 'As a file your classmates can import', icon: 'share-outline', onPress: shareSubjects },
  ];

  return (
    <Screen
      title="Subjects"
      subtitle={subjects.length > 0 ? `Semester ${semester}, ${countOf(credits, 'credit')}` : `Semester ${semester}`}
      actions={subjects.length > 0 ? <AddButton label="Add Subjects" onPress={() => setMenuOpen(true)} /> : undefined}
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
        <EmptyState
          icon="book-outline"
          title="Add Your Subjects"
          message="Your timetable, attendance and grades are all built on them."
          action={{ label: 'Add a Subject', onPress: addSubject }}
          others={[{ label: 'Import a Ready-made List', onPress: () => router.push('/import-subjects') }]}
        />
      )}
      <ActionMenu visible={menuOpen} onClose={() => setMenuOpen(false)} title="Your Subjects" actions={addActions} />
      {selectedSubject ? <SubjectMenu subject={selectedSubject} visible={selected.isOpen} onClose={selected.close} /> : null}
    </Screen>
  );
}
