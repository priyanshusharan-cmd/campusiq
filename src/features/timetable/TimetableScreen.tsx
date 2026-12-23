import { format, parseISO } from 'date-fns';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, EmptyState, IconButton } from '@/components/ui';
import { useCollegeHours } from '@/hooks/useCollegeHours';
import { useLayout } from '@/hooks/useLayout';
import { useActiveSubjects, useCurrentMinute, useSettingsStore } from '@/stores';
import { layout, spacing, useTheme } from '@/theme';
import { ClassSheet } from './components/ClassSheet';
import { DayMenu } from './components/DayMenu';
import { DayView } from './components/DayView';
import { FileMenu } from './components/FileMenu';
import { FreeTimeMenu, type FreeTime } from './components/FreeTimeMenu';
import { MonthView } from './components/MonthView';
import { OtherWeekNotice } from './components/OtherWeekNotice';
import { TimetableFrame } from './components/TimetableFrame';
import { ViewBar, type TimetableView } from './components/ViewBar';
import { WeekGrid } from './components/WeekGrid';
import type { ScheduledClass } from './daySchedule';
import { useDaySources } from './hooks/useDaySources';
import { useSchedule } from './hooks/useSchedule';
import { useSelectedDate } from './hooks/useSelectedDate';
import { useSheetItem } from '@/hooks/useSheetItem';
import { useTimetableFile } from './hooks/useTimetableFile';
import { formatWeek, getWeekDates, hideFreeWeekend, shiftDate } from './weekDates';

/** Narrower than this, "Add class" becomes a plus so the title stays on one line. */
const ROOM_FOR_LABEL = 360;

/** The student's classes by day, week or month. */
export default function TimetableScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { isWide, width } = useLayout();
  const weekStartsOn = useSettingsStore((s) => s.weekStartsOn);
  const collegeHours = useCollegeHours();
  const hasSubjects = useActiveSubjects().length > 0;
  const now = useCurrentMinute();

  const [view, setView] = useState<TimetableView>(isWide ? 'week' : 'day');
  const { today, date, selectDate } = useSelectedDate(collegeHours);
  const getDay = useSchedule(collegeHours);
  const daySources = useDaySources();
  const classSheet = useSheetItem<ScheduledClass>();
  const freeTimeMenu = useSheetItem<FreeTime>();
  const dayMenu = useSheetItem<string>();
  const { importTimetable } = useTimetableFile();

  const weekDates = getWeekDates(date, weekStartsOn);
  const days = hideFreeWeekend(weekDates.map(getDay), date);

  const addClass = () => router.push({ pathname: '/create-class', params: { initialDay: format(parseISO(date), 'EEEE'), date } });
  const openDay = (next: string) => {
    selectDate(next);
    setView('day');
  };

  const addButton =
    width < ROOM_FOR_LABEL ? (
      <IconButton icon="add" label="Add class" color={colors.onPrimary} onPress={addClass} style={{ backgroundColor: colors.primary }} />
    ) : (
      <Button label="Add class" size="sm" onPress={addClass} style={styles.add} />
    );

  if (!hasSubjects) {
    return (
      <TimetableFrame>
        <EmptyState icon="book-outline" title="Add your first subject" message="Then add its classes, and your week appears here." action={{ label: 'Add a subject', onPress: () => router.push('/create-subject') }} />
        <Button label="Import a classmate's timetable" variant="quiet" onPress={importTimetable} style={styles.import} />
      </TimetableFrame>
    );
  }

  return (
    <TimetableFrame
      actions={
        <>
          <FileMenu onMarkDay={view === 'day' ? () => dayMenu.open(date) : undefined} />
          {addButton}
        </>
      }
    >
      <View style={isWide ? null : styles.inset}>
        <ViewBar view={view} onChange={setView} onPreviousWeek={() => selectDate(shiftDate(date, -7))} onNextWeek={() => selectDate(shiftDate(date, 7))} />
        {view !== 'month' && !weekDates.includes(today) ? <OtherWeekNotice week={formatWeek(weekDates, today)} onToday={() => selectDate(today)} /> : null}
      </View>
      {view === 'day' ? (
        <DayView
          week={days}
          day={getDay(date)}
          collegeHours={collegeHours}
          now={now}
          onSelect={selectDate}
          onPressClass={classSheet.open}
          onPressFree={freeTimeMenu.open}
          onAddClass={addClass}
          onChangeDay={() => dayMenu.open(date)}
        />
      ) : null}
      {view === 'week' ? <WeekGrid days={days} collegeHours={collegeHours} now={now} onOpenDay={openDay} onPressClass={classSheet.open} onPressFree={freeTimeMenu.open} /> : null}
      {view === 'month' ? <MonthView date={date} sources={daySources} onPressDay={dayMenu.open} /> : null}

      <ClassSheet item={classSheet.item} today={today} visible={classSheet.isOpen} onClose={classSheet.close} />
      <FreeTimeMenu slot={freeTimeMenu.item} visible={freeTimeMenu.isOpen} onClose={freeTimeMenu.close} />
      <DayMenu date={dayMenu.item} sources={daySources} visible={dayMenu.isOpen} onClose={dayMenu.close} onOpenDay={openDay} />
    </TimetableFrame>
  );
}

const styles = StyleSheet.create({
  add: { alignSelf: 'center' },
  import: { alignSelf: 'center', marginTop: -spacing.xl },
  inset: { paddingHorizontal: layout.gutter },
});
