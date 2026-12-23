import { format } from 'date-fns';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, EmptyState, Sheet, Text } from '@/components/ui';
import { describeDay } from '@/features/today/dayHeadline';
import { useUpcomingDay } from '@/features/today/hooks/useUpcomingDay';
import { formatShortTime } from '@/lib/dateUtils';
import { timeToMinutes, toDateString } from '@/lib/schedule';
import { useCurrentMinute, useTimetableStore, useTodayClasses } from '@/stores';
import { spacing, useTheme } from '@/theme';
import { useClassMarks } from '../hooks/useClassMarks';
import { MarkRow } from './MarkRow';

interface MarkTodaySheetProps {
  visible: boolean;
  onClose: () => void;
}

/** Marks every class of today in one place. */
export function MarkTodaySheet({ visible, onClose }: MarkTodaySheetProps) {
  const { colors } = useTheme();
  const now = useCurrentMinute();
  const classes = useTodayClasses();
  const { getStatus, setStatus } = useClassMarks();
  const date = toDateString(now);
  const minute = now.getHours() * 60 + now.getMinutes();

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Mark today"
      message={format(now, 'EEEE d MMMM')}
      footer={classes.length > 0 ? <Button label="Done" block onPress={onClose} /> : undefined}
    >
      {classes.length === 0 ? <NoClassesToday now={now} onClose={onClose} /> : null}
      {classes.map((entry, index) => {
        const item = { subjectId: entry.subjectId, date, entryId: entry.id };
        return (
          <View key={entry.id} style={index > 0 ? [styles.divided, { borderTopColor: colors.divider }] : null}>
            <MarkRow entry={entry} hasStarted={timeToMinutes(entry.startTime) <= minute} status={getStatus(item)} onChange={(status) => setStatus(item, status)} />
          </View>
        );
      })}
      {classes.length > 0 ? (
        <Text variant="small" tone="secondary">
          {"Classes you don't mark count as attended once they are over."}
        </Text>
      ) : null}
    </Sheet>
  );
}

/** Says why there is nothing to mark, and what comes next. */
function NoClassesToday({ now, onClose }: { now: Date; onClose: () => void }) {
  const router = useRouter();
  const today = toDateString(now);
  const event = useTimetableStore((s) => s.events[today]);
  const upcoming = useUpcomingDay(today);
  const title = event === 'holiday' ? 'Today is a holiday' : event === 'exam' ? 'Today is an exam day' : 'No classes today';

  if (!upcoming) {
    const addClass = () => {
      onClose();
      router.push('/create-class');
    };
    return <EmptyState icon="calendar-outline" title={title} message="There are none in the next week either. Add your weekly classes to mark them here." action={{ label: 'Add a class', onPress: addClass }} />;
  }
  const [next] = upcoming.classes;
  const day = describeDay(upcoming.date, now).replace('Tomorrow', 'tomorrow');
  return <EmptyState icon="calendar-outline" title={title} message={`Your next class is ${next.subjectName}, ${day} at ${formatShortTime(next.startTime)}.`} />;
}

const styles = StyleSheet.create({
  divided: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.md },
});
