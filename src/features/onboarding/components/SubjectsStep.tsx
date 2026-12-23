import type { Href } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, ListRow } from '@/components/ui';
import { spacing } from '@/theme';
import { OnboardingFrame } from './OnboardingFrame';

interface SubjectsStepProps {
  name: string;
  semester: number;
  /** Opens Home, then the given screen on top of it. */
  onOpen: (href?: Href) => void;
  onBack: () => void;
}

/** Three ways to get a timetable into the app, quickest first. */
export function SubjectsStep({ name, semester, onOpen, onBack }: SubjectsStepProps) {
  const firstName = name.trim().split(/\s+/)[0];
  return (
    <OnboardingFrame progress="Step 2 of 2" title={firstName ? `Almost there, ${firstName}` : 'Almost there'} detail="How do you want to add your timetable?" sun={0.36} onBack={onBack}>
      <View style={styles.rows}>
        <ListRow icon="camera-outline" title="Use a photo of it" subtitle="AI reads it and you check the result" onPress={() => onOpen('/campus-ai?start=timetable')} />
        <ListRow
          icon="download-outline"
          title="Import a list"
          subtitle="Ready-made, or a file from a classmate"
          onPress={() => onOpen({ pathname: '/import-subjects', params: { targetSemester: String(semester) } })}
        />
        <ListRow icon="create-outline" title="Type it in" subtitle="One subject at a time" onPress={() => onOpen('/create-subject')} />
      </View>
      <Button label="Skip for now" variant="quiet" onPress={() => onOpen()} style={styles.skip} />
    </OnboardingFrame>
  );
}

const styles = StyleSheet.create({
  /** Rows bring their own side padding. */
  rows: { marginHorizontal: -spacing.lg, marginTop: -spacing.sm },
  skip: { alignSelf: 'center', marginTop: spacing.md },
});
