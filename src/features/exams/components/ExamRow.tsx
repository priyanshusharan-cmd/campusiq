import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SubjectTile } from '@/components/subject';
import { Text } from '@/components/ui';
import { formatTime } from '@/lib/dateUtils';
import { spacing, useTheme } from '@/theme';
import { describeDaysLeft, describeExam, type ExamItem } from '../examList';

interface ExamRowProps extends ExamItem {
  now: Date;
  onPress: () => void;
}

/** One exam: the subject and how long until it, then what, when and where. */
export function ExamRow({ exam, subject, now, onPress }: ExamRowProps) {
  const { colors } = useTheme();
  const { name, code, color, icon } = subject;
  const note = describeExam(exam);
  const daysLeft = describeDaysLeft(exam.date, now);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, daysLeft, note, exam.startTime ? formatTime(exam.startTime) : null].filter(Boolean).join(', ')}
      accessibilityHint="Opens it to read or change"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? { backgroundColor: colors.surfacePressed } : null]}
    >
      <SubjectTile name={name} code={code} color={color} icon={icon} />
      <View style={styles.text}>
        <View style={styles.top}>
          <Text variant="bodySemiBold" style={styles.name}>
            {name}
          </Text>
          {daysLeft ? <Text variant="bodySemiBold">{daysLeft}</Text> : null}
        </View>
        <Text variant="small" tone="secondary">
          {note}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62, paddingHorizontal: spacing.lg, paddingVertical: 10 },
  text: { flex: 1, minWidth: 0 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  name: { flex: 1, minWidth: 0 },
});
