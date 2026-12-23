import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SegmentedControl, type SegmentOption } from '@/components/form';
import { Card, Chip, RowGroup, Section, Text } from '@/components/ui';
import { layout, spacing } from '@/theme';
import type { ClassType, Subject } from '@/types';
import { matchesFilter, type HistoryFilter, type PastClass } from '../classHistory';
import { useSheetItem } from '../hooks/useSheetItem';
import { ClassMarkSheet, type MarkableClass } from './ClassMarkSheet';
import { PastClassRow } from './PastClassRow';

interface PastClassesProps {
  subject: Subject;
  classes: readonly PastClass[];
  /** Offers theory and lab apart. */
  hasBothTypes: boolean;
}

const FILTERS: readonly { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'present', label: 'Attended' },
  { value: 'absent', label: 'Missed' },
  { value: 'assumed', label: 'Not marked' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'holiday', label: 'Holiday' },
];

type TypeFilter = 'both' | ClassType;
const TYPES: readonly SegmentOption<TypeFilter>[] = [
  { value: 'both', label: 'Both' },
  { value: 'lecture', label: 'Theory' },
  { value: 'lab', label: 'Lab' },
];

const RECENT = 4;

/** The latest classes, and on request all of them with filters. Pressing one changes its mark. */
export function PastClasses({ subject, classes, hasBothTypes }: PastClassesProps) {
  const [showsAll, setShowsAll] = useState(false);
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [type, setType] = useState<TypeFilter>('both');
  const editing = useSheetItem<MarkableClass>();

  const ofType = hasBothTypes && type !== 'both' ? classes.filter((item) => item.type === type) : classes;
  const shown = showsAll ? ofType.filter((item) => matchesFilter(item, filter)) : classes.slice(0, RECENT);
  // A filter that finds nothing is left out, except the one in use.
  const filters = FILTERS.filter(({ value }) => value === filter || ofType.some((item) => matchesFilter(item, value)));

  const edit = ({ date, entry, entryId, recordId }: PastClass) => editing.open({ subjectId: subject.id, date, entryId, recordId, startTime: entry?.startTime });
  const toggleAll = () => {
    setShowsAll(!showsAll);
    setFilter('all');
    setType('both');
  };

  if (classes.length === 0) return null;
  return (
    <Section title="Past classes" action={classes.length > RECENT ? { label: showsAll ? 'Show fewer' : `Show all ${classes.length}`, onPress: toggleAll } : undefined}>
      {showsAll ? (
        <View style={styles.filters}>
          {hasBothTypes ? <SegmentedControl accessibilityLabel="Class type" options={TYPES} value={type} onChange={setType} /> : null}
          <View style={styles.chips}>
            {filters.map(({ value, label }) => (
              <Chip key={value} label={label} selected={value === filter} onPress={() => setFilter(value)} />
            ))}
          </View>
        </View>
      ) : null}
      {shown.length > 0 ? (
        <RowGroup>
          {shown.map((item) => (
            <PastClassRow key={item.key} item={item} onPress={() => edit(item)} />
          ))}
        </RowGroup>
      ) : (
        <Card>
          <Text tone="secondary">No classes match this filter.</Text>
        </Card>
      )}
      <ClassMarkSheet visible={editing.isOpen} onClose={editing.close} subjectName={subject.name} item={editing.item} />
    </Section>
  );
}

const styles = StyleSheet.create({
  filters: { gap: spacing.md, paddingBottom: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingHorizontal: layout.gutter - layout.cardGutter },
});
