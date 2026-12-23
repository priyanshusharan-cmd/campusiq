import { format, parseISO } from 'date-fns';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, ListRow, RowGroup, Sheet, statusLooks, Text } from '@/components/ui';
import { formatTime } from '@/lib/dateUtils';
import { getClassesOnDate } from '@/lib/schedule';
import { useProfileStore, useTimetableStore } from '@/stores';
import { spacing } from '@/theme';
import type { Subject, TimetableEntry } from '@/types';
import { useClassMarks } from '../hooks/useClassMarks';
import { useSheetItem } from '../hooks/useSheetItem';
import { ClassMarkSheet, type MarkableClass } from './ClassMarkSheet';

interface DaySheetProps {
  subject: Subject;
  visible: boolean;
  onClose: () => void;
  /** Kept while the sheet slides away, so its text does not vanish first. */
  date: string | null;
}

const describeClass = ({ type, room }: TimetableEntry) => [type === 'lab' ? 'Lab' : 'Theory', room].filter(Boolean).join(', ');

/** What pressing a day in the calendar does: marks its class, asks which one, or offers an extra class. */
export function DaySheet({ subject, visible, onClose, date }: DaySheetProps) {
  const entries = useTimetableStore((s) => s.entries);
  const semester = useProfileStore((s) => s.profile);
  const { getStatus } = useClassMarks();
  const choice = useSheetItem<MarkableClass>();
  if (!date) return null;

  // Holidays and exam days are included, because a class may have taken place anyway.
  const classes = getClassesOnDate(entries.filter((entry) => entry.subjectId === subject.id), date, { semester });
  const toItem = (entry: TimetableEntry): MarkableClass => ({ subjectId: subject.id, date, entryId: entry.id, startTime: entry.startTime });
  const title = format(parseISO(date), 'EEEE d MMMM');

  if (classes.length === 0) return <EmptyDay subject={subject} visible={visible} onClose={onClose} date={date} title={title} />;
  if (classes.length === 1) return <ClassMarkSheet visible={visible} onClose={onClose} subjectName={subject.name} item={toItem(classes[0])} />;
  return (
    <Sheet visible={visible} onClose={onClose} title={title} message="Which class do you want to mark?">
      <View style={styles.rows}>
        <RowGroup>
          {classes.map((entry) => {
            const status = getStatus(toItem(entry));
            return (
              <ListRow
                key={entry.id}
                title={formatTime(entry.startTime)}
                subtitle={describeClass(entry)}
                value={status ? statusLooks[status].label : 'Not marked'}
                onPress={() => choice.open(toItem(entry))}
              />
            );
          })}
        </RowGroup>
      </View>
      <ClassMarkSheet visible={choice.isOpen} onClose={choice.close} subjectName={subject.name} item={choice.item} />
    </Sheet>
  );
}

function EmptyDay({ subject, visible, onClose, date, title }: Omit<DaySheetProps, 'date'> & { date: string; title: string }) {
  const router = useRouter();
  const semester = useProfileStore((s) => s.profile);
  const { semesterStartDate: start, semesterEndDate: end } = semester ?? {};
  const isOutside = Boolean((start && date < start) || (end && date > end));
  const go = (open: () => void) => () => {
    onClose();
    open();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={title}
      footer={
        isOutside ? (
          <Button label="Change semester dates" variant="secondary" block onPress={go(() => router.push({ pathname: '/profile', params: { edit: '1' } }))} />
        ) : (
          <Button label="Add an extra class" block onPress={go(() => router.push({ pathname: '/create-extra-class', params: { subjectId: subject.id, date } }))} />
        )
      }
    >
      <Text tone="secondary">{isOutside ? 'This day is outside your semester, so its classes are not counted.' : `${subject.name} has no class on this day.`}</Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  /** Cancels the rows' own padding, so their text lines up with the sheet's title. */
  rows: { marginHorizontal: -spacing.lg },
});
