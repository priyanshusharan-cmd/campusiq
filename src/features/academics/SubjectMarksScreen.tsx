import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { EmptyState, Screen } from '@/components/ui';
import { useSubjectStore } from '@/stores';
import { SubjectMarksEditor } from './components/SubjectMarksEditor';

export default function SubjectMarksScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const subject = useSubjectStore((s) => s.subjects.find((item) => item.id === id));

  if (!subject) {
    return (
      <Screen title="Marks">
        <EmptyState
          icon="school-outline"
          title="This subject isn't here"
          message="It may have been deleted. Your other subjects are on the Grades screen."
          action={{ label: 'Open Grades', onPress: () => router.navigate('/gpa') }}
        />
      </Screen>
    );
  }
  // A new key per subject, so marks typed for one never carry over to another.
  return <SubjectMarksEditor key={subject.id} subject={subject} />;
}
