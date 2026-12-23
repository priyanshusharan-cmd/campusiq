import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { spacing } from '@/theme';
import type { SubjectPageData } from '../hooks/useSubjectPage';
import { answerSubject } from '../subjectAnswer';
import { ForecastStrip } from './ForecastStrip';

/** What to do about this subject, and for one below its target, what each next class brings. */
export function SubjectAnswer({ attendance, recovery }: Pick<SubjectPageData, 'attendance' | 'recovery'>) {
  const { title, detail } = answerSubject(attendance, recovery);
  return (
    <View style={styles.answer}>
      <View style={styles.words}>
        <Text variant="h2" heading>
          {title}
        </Text>
        <Text tone="secondary">{detail}</Text>
      </View>
      {recovery && recovery.steps.length > 0 ? <ForecastStrip attendance={attendance} steps={recovery.steps} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  answer: { gap: 10 },
  words: { gap: 2 },
});
