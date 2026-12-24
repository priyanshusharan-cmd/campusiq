import { format, parseISO } from 'date-fns';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyState, Screen } from '@/components/ui';
import { useCollegeHours } from '@/hooks/useCollegeHours';
import { useLayout } from '@/hooks/useLayout';
import { useActiveSubjects, useCurrentMinute, useSettingsStore } from '@/stores';
import { layout } from '@/theme';
import { AddMenu } from './components/AddMenu';
import { ClassSheet } from './components/ClassSheet';
import { DayMenu } from './components/DayMenu';
import { DayView } from './components/DayView';
import { FreeTimeMenu, type FreeTime } from './components/FreeTimeMenu';
import { MonthRow } from './components/MonthRow';
import { MonthView } from './components/MonthView';
import { TimetableFrame } from './components/TimetableFrame';
import { ViewBar, type TimetableView } from './components/ViewBar';
import { WeekGrid } from './components/WeekGrid';
import type { ScheduledClass } from './daySchedule';
import { useDaySources } from './hooks/useDaySources';
import { useSchedule } from './hooks/useSchedule';
import { useSelectedDate } from './hooks/useSelectedDate';
import { useSheetItem } from '@/hooks/useSheetItem';
import { useTimetableFile } from './hooks/useTimetableFile';
import { formatMonths, getWeekDates, hideFreeWeekend, shiftDate } from './weekDates';

/** The student's classes by day, week or month. */
export default function TimetableScreen() {
  const router = useRouter();
  const { isWide } = useLayout();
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
  const shownDates = view === 'day' ? [date] : weekDates;
  const days = hideFreeWeekend(weekDates.map(getDay), date);

  const addClass = () => router.push({ pathname: '/create-class', params: { initialDay: format(parseISO(date), 'EEEE'), date } });
  const openDay = (next: string) => {
    selectDate(next);
    setView('day');
  };

  if (!hasSubjects) {
    return (
      <Screen title="Timetable" back={false} isTab>
        <EmptyState
          icon="book-outline"
          title="Start with Your Subjects"
          message="Then add their classes, and your week appears here."
          action={{ label: 'Subjects', onPress: () => router.push('/academics/subjects') }}
          others={[{ label: 'Read It from a Photo', onPress: () => router.push('/timetable-photo') }, { label: "Import a Classmate's Timetable", onPress: importTimetable }]}
        />
      </Screen>
    );
  }

  return (
    <TimetableFrame actions={<AddMenu onAddClass={addClass} />}>
      <View style={isWide ? null : styles.inset}>
        <ViewBar view={view} onChange={setView} onPreviousWeek={() => selectDate(shiftDate(date, -7))} onNextWeek={() => selectDate(shiftDate(date, 7))} />
        {view === 'month' ? null : <MonthRow month={formatMonths(shownDates, today)} onToday={shownDates.includes(today) ? undefined : () => selectDate(today)} />}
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
      <DayMenu date={dayMenu.item} sources={daySources} visible={dayMenu.isOpen} onClose={dayMenu.close} onOpenDay={view === 'month' ? openDay : undefined} />
    </TimetableFrame>
  );
}

const styles = StyleSheet.create({
  inset: { paddingHorizontal: layout.gutter },
});
