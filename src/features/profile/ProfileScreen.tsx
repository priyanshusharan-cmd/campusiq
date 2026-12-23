import { format, parseISO } from 'date-fns';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, ListRow, RowGroup, Screen, Text } from '@/components/ui';
import { describeProjection } from '@/features/academics/gradeWords';
import { useTodayData } from '@/features/today/hooks/useTodayData';
import { getGPALabel } from '@/lib';
import { formatProjectedSgpa } from '@/lib/sgpaProjection';
import { useAcademicStore, useProfileStore } from '@/stores';
import { layout, spacing } from '@/theme';
import { AvatarEditor } from './components/AvatarEditor';
import { FigureRow } from './components/FigureRow';
import { FinishSemesterSheet } from './components/FinishSemesterSheet';
import { toProfileValues } from './profileForm';
import { describeCredits, summarizeCredits } from './semesters';

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const showDate = (value: string) => (value ? format(parseISO(value), 'd MMM yyyy') : '');

export function ProfileScreen() {
  const router = useRouter();
  const [finishing, setFinishing] = useState(false);
  const profile = useProfileStore((s) => s.profile);
  const semesters = useAcademicStore((s) => s.semesters);
  const { cgpa, sgpaProjection, isSemesterComplete } = useTodayData();

  const values = toProfileValues(profile);
  const semester = values.currentSemester ?? 1;
  const credits = summarizeCredits(semesters);
  const details = [
    { title: 'College', value: values.college },
    { title: 'Section', value: values.section },
    { title: 'Roll number', value: values.enrollmentNumber },
    { title: 'Email', value: values.email },
    { title: 'Date of birth', value: showDate(values.dob) },
  ];

  const missing = details.filter(({ value }) => !value).map(({ title }) => title.toLowerCase());
  const edit = () => router.push('/profile/edit');

  return (
    <Screen title="Profile" actions={<Button label="Edit" size="sm" onPress={edit} />} contentStyle={styles.content}>
      <View style={styles.identity}>
        <AvatarEditor name={values.name} uri={profile?.avatarUri} />
        <View style={styles.names}>
          <Text variant="h2">{values.name || 'Your name'}</Text>
          <Text tone="secondary">{[values.branch, `semester ${semester}`].filter(Boolean).join(', ')}</Text>
        </View>
      </View>
      <RowGroup>
        <FigureRow
          title={isSemesterComplete ? 'SGPA' : 'Expected SGPA'}
          note={isSemesterComplete ? 'From your saved results' : capitalise(describeProjection(sgpaProjection))}
          figure={formatProjectedSgpa(sgpaProjection)}
          onPress={() => router.push('/gpa?tab=goals')}
        />
        <FigureRow title="CGPA" note={cgpa > 0 ? capitalise(getGPALabel(cgpa).toLowerCase()) : 'Appears with your first results'} figure={cgpa > 0 ? cgpa.toFixed(2) : '–'} onPress={() => router.push('/gpa?tab=tracker')} />
        <FigureRow title="Credits earned" note={describeCredits(credits)} figure={credits.registered > 0 ? String(credits.completed) : '–'} />
      </RowGroup>
      <RowGroup>
        <ListRow title="Classes start" value={showDate(values.semesterStartDate) || 'Not added'} />
        <ListRow title="Classes end" value={showDate(values.semesterEndDate) || 'Not added'} />
        <ListRow title={`Finish semester ${semester}`} onPress={() => setFinishing(true)} />
      </RowGroup>
      <RowGroup>
        {details
          .filter(({ value }) => value)
          .map((detail) => (
            <ListRow key={detail.title} {...detail} />
          ))}
        {missing.length > 0 ? <ListRow title={`Add ${missing.join(', ')}`} onPress={edit} /> : null}
      </RowGroup>
      <FinishSemesterSheet key={semester} visible={finishing} onClose={() => setFinishing(false)} semester={semester} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: layout.gutter - layout.cardGutter },
  names: { flex: 1, minWidth: 0 },
});
