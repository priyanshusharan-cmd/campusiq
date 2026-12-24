import type { Href } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, ListRow } from '@/components/ui';
import { countOf } from '@/lib/subjectData';
import { useSubjectsForSemester } from '@/stores';
import { spacing } from '@/theme';
import { OnboardingFrame } from './OnboardingFrame';

interface SubjectsStepProps {
  name: string;
  semester: number;
  /** Opens a screen that comes back to this step. */
  onOpen: (href: Href) => void;
  onFinish: () => void;
  onBack: () => void;
}

/** Three ways to get a timetable into the app, quickest first. */
export function SubjectsStep({ name, semester, onOpen, onFinish, onBack }: SubjectsStepProps) {
  const firstName = name.trim().split(/\s+/)[0];
  const subjects = useSubjectsForSemester(semester).length;
  const isStarted = subjects > 0;
  const title = isStarted ? "You're all set" : 'Almost there';
  return (
    <OnboardingFrame progress="Step 2 of 2" title={firstName ? `${title}, ${firstName}` : title} detail={isStarted ? `${countOf(subjects, 'subject')} added. Add more now or later.` : 'How do you want to add your timetable?'} sun={0.36} onBack={onBack}>
      <View style={styles.rows}>
        <ListRow icon="camera-outline" title="Use a Photo of It" subtitle="AI reads it and you check the result" onPress={() => onOpen('/timetable-photo')} />
        <ListRow
          icon="download-outline"
          title="Import a List"
          subtitle="Ready-made, or a file from a classmate"
          onPress={() => onOpen({ pathname: '/import-subjects', params: { targetSemester: String(semester) } })}
        />
        <ListRow icon="create-outline" title="Type It In" subtitle="One subject at a time" onPress={() => onOpen('/create-subject')} />
      </View>
      {isStarted ? <Button label="Finish" size="lg" block onPress={onFinish} style={styles.finish} /> : <Button label="Skip for Now" variant="secondary" onPress={onFinish} style={styles.skip} />}
    </OnboardingFrame>
  );
}

const styles = StyleSheet.create({
  /** Rows bring their own side padding. */
  rows: { marginHorizontal: -spacing.lg, marginTop: -spacing.sm },
  finish: { marginTop: spacing.lg },
  skip: { alignSelf: 'center', marginTop: spacing.md },
});
