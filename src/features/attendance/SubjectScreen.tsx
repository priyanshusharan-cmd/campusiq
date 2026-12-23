import { useFocusEffect, useRouter as useExpoRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Card, EmptyState, RowGroup, Screen } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { useRouter } from '@/platform/router';
import { layout, radius, spacing, useTheme } from '@/theme';
import type { Subject } from '@/types';
import { OutlookRow } from '@/components/subject/OutlookRow';
import { PastClasses } from './components/PastClasses';
import { ScheduledClasses } from './components/ScheduledClasses';
import { SubjectAnswer } from './components/SubjectAnswer';
import { SubjectCalendar } from './components/SubjectCalendar';
import { SubjectDetails } from './components/SubjectDetails';
import { SubjectHeader } from './components/SubjectHeader';
import { WhatIfSection } from './components/WhatIfSection';
import { useSubject, useSubjectPage } from './hooks/useSubjectPage';

/** One subject's attendance. Opens from anywhere a class or subject is shown. */
export function SubjectScreen({ subjectId }: { subjectId: string }) {
  const router = useRouter();
  const subject = useSubject(subjectId);
  const [existedAtStart] = useState(subject !== undefined);
  const wasDeleted = existedAtStart && !subject;

  // Deleting happens in the edit form. Coming back from it, there is nothing left to show.
  useFocusEffect(
    useCallback(() => {
      if (wasDeleted) router.back();
    }, [router, wasDeleted]),
  );

  if (subject) return <SubjectPage subject={subject} />;
  if (wasDeleted) return null;
  return (
    <Screen title="Subject">
      <EmptyState
        icon="book-outline"
        title="This subject isn't here any more"
        message="It may have been deleted."
        action={{ label: 'See your subjects', onPress: () => router.replace('/academics/subjects') }}
      />
    </Screen>
  );
}

function SubjectPage({ subject }: { subject: Subject }) {
  const { colors } = useTheme();
  const { isWide } = useLayout();
  const router = useRouter();
  const { push } = useExpoRouter();
  const { attendance, recovery, byType, pastClasses, dayMarks } = useSubjectPage(subject);

  const answer = <SubjectAnswer attendance={attendance} recovery={recovery} />;
  const calendar = <SubjectCalendar subject={subject} dayMarks={dayMarks} />;
  const typesApart = byType ? (
    <RowGroup>
      <OutlookRow attendance={{ ...byType.theory, subjectName: 'Theory' }} />
      <OutlookRow attendance={{ ...byType.lab, subjectName: 'Lab' }} />
    </RowGroup>
  ) : null;
  const whatIf = attendance.totalClasses > 0 ? <WhatIfSection attendance={attendance} /> : null;
  const past = <PastClasses subject={subject} classes={pastClasses} hasBothTypes={byType !== null} />;
  const scheduled = <ScheduledClasses subject={subject} />;
  const details = <SubjectDetails subject={subject} attendance={attendance} />;

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.scroll}>
      <SubjectHeader subject={subject} attendance={attendance} onBack={router.back} onEdit={() => push({ pathname: '/create-subject', params: { id: subject.id } })} />
      {isWide ? (
        <View style={styles.wideBody}>
          <View style={styles.wideColumn}>
            <Card padding={spacing['2xl']}>{answer}</Card>
            {typesApart}
            {whatIf}
            {scheduled}
            {details}
          </View>
          <View style={styles.wideColumn}>
            <Card padding={spacing['2xl']}>{calendar}</Card>
            {past}
          </View>
        </View>
      ) : (
        <View style={styles.body}>
          <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
            {answer}
            {calendar}
          </View>
          <View style={styles.sections}>
            {typesApart}
            {whatIf}
            {past}
            {scheduled}
            {details}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

/** How far the white sheet rises over the hills. */
const OVERLAP = 24;

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingBottom: spacing['4xl'] },
  body: { marginTop: -OVERLAP },
  sheet: { gap: spacing.sm, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderCurve: 'continuous', paddingHorizontal: layout.gutter, paddingTop: 22, paddingBottom: spacing.xl },
  sections: { gap: spacing['2xl'], paddingHorizontal: layout.cardGutter, paddingTop: spacing.lg },
  wideBody: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl, marginTop: -OVERLAP, paddingHorizontal: spacing['2xl'], width: '100%', maxWidth: layout.pageMaxWidth + spacing['2xl'] * 2, alignSelf: 'center' },
  wideColumn: { flex: 1, minWidth: 0, gap: spacing['2xl'] },
});
