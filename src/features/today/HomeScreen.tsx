import { format } from 'date-fns';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Card, EmptyState, StatRow, Text } from '@/components/ui';
import { OutlookRow } from '@/components/subject/OutlookRow';
import { useLayout } from '@/hooks/useLayout';
import { MarkTodaySheet } from '@/features/attendance/components/MarkTodaySheet';
import { sortByUrgency } from '@/features/attendance/overview';
import { formatPercent } from '@/lib/percent';
import { formatProjectedSgpa } from '@/lib/sgpaProjection';
import { getDayStatus, timeToMinutes, toDateString } from '@/lib/schedule';
import { useActiveSubjects, useAttendanceStore, useCurrentMinute, useDrawerStore, useProfileStore, useSubjectAttendance, useTimetableStore } from '@/stores';
import { layout, radius, spacing, useTheme } from '@/theme';
import type { TimetableEntryWithSubject } from '@/types';
import { ClassList } from './components/ClassList';
import { DaySummary } from './components/DaySummary';
import { NextClassAnswer } from './components/NextClassAnswer';
import { SkyHeader } from './components/SkyHeader';
import { describeDay, getHeadline, getSkyMode, getSunPosition, type Headline } from './dayHeadline';
import { useTodayData } from './hooks/useTodayData';
import { useCollegeHours } from '@/hooks/useCollegeHours';
import { useSheetItem } from '@/hooks/useSheetItem';
import { useUpcomingDay } from '@/hooks/useUpcomingDay';
import { ClassSheet } from '@/features/timetable/components/ClassSheet';
import type { ScheduledClass } from '@/features/timetable/daySchedule';
import { useSchedule } from '@/features/timetable/hooks/useSchedule';

/** Below this width the full date does not fit between the header buttons. */
const NARROW = 370;
const NO_VALUE = '–';

export default function HomeScreen() {
  const { colors } = useTheme();
  const { isWide, width } = useLayout();
  const { fontScale } = useWindowDimensions();
  const [markingToday, setMarkingToday] = useState(false);
  const router = useRouter();
  const now = useCurrentMinute();
  const today = toDateString(now);

  const profile = useProfileStore((s) => s.profile);
  const openDrawer = useDrawerStore((s) => s.openDrawer);
  const clearMark = useAttendanceStore((s) => s.clearClassMark);
  const event = useTimetableStore((s) => s.events[today]);
  const subjects = useActiveSubjects();
  const attendance = useSubjectAttendance();
  const upcoming = useUpcomingDay(today);
  const getDay = useSchedule(useCollegeHours());
  const classSheet = useSheetItem<ScheduledClass>();
  const { todayClasses, cgpa, sgpaProjection, isSemesterComplete, overallAttendance, getClassAttendanceStatus, markClassAttendance } = useTodayData();

  const status = useMemo(() => getDayStatus(todayClasses, format(now, 'HH:mm')), [now, todayClasses]);
  const focus = status.current ?? status.next;
  const focusAttendance = attendance.find((item) => item.subjectId === focus?.subjectId);
  const mark = (entry: TimetableEntryWithSubject, next: Parameters<typeof markClassAttendance>[2]) => markClassAttendance(entry.subjectId, entry.id, next);
  const clear = (entry: TimetableEntryWithSubject) => clearMark(entry.subjectId, today, entry.id);
  const minute = now.getHours() * 60 + now.getMinutes();
  // What is still to come matters more than what is over.
  const [over, ahead] = partition(todayClasses.filter((entry) => entry.id !== focus?.id), (entry) => timeToMinutes(entry.startTime) <= minute);
  const openClass = (entry: TimetableEntryWithSubject) => {
    const item = getDay(today).classes.find(({ entry: { id } }) => id === entry.id);
    if (item) classSheet.open(item);
  };
  const todayList = { now, getStatus: getClassAttendanceStatus, onOpen: openClass };

  const hasSemester = Boolean(profile?.semesterStartDate && profile.semesterEndDate);
  const hasSubjects = subjects.length > 0;
  const firstName = profile?.name?.trim().split(/\s+/)[0];
  const welcome: Headline = { title: firstName ? `Hello, ${firstName}` : 'Hello', detail: "Let's set up your semester" };
  const headline = hasSemester && hasSubjects ? getHeadline({ now, status, totalToday: todayClasses.length, event, upcoming }) : welcome;

  const setup = !hasSemester ? (
    <EmptyState
      icon="calendar-outline"
      title="Add Your Semester Dates"
      message="CampusIQ counts your classes between the first and last day of the semester."
      action={{ label: 'Add Dates', onPress: () => router.push({ pathname: '/profile', params: { edit: '1' } }) }}
    />
  ) : !hasSubjects ? (
    <EmptyState
      icon="book-outline"
      title="Start with Your Subjects"
      message="Then add their classes, and Home will tell you what's next and whether you can skip it."
      action={{ label: 'Subjects', onPress: () => router.push('/academics/subjects') }}
    />
  ) : null;

  const dayPlan = (
    <>
      {focus && focusAttendance ? (
        <NextClassAnswer
          entry={focus}
          attendance={focusAttendance}
          inProgress={status.current !== null}
          status={getClassAttendanceStatus(focus.id)}
          onMark={(next) => mark(focus, next)}
          onClear={() => clear(focus)}
        />
      ) : null}
      {focus ? <ClassList classes={[...ahead, ...over]} attendance={attendance} today={todayList} /> : null}
      {!focus && over.length > 0 ? <DaySummary statuses={over.map((entry) => getClassAttendanceStatus(entry.id))} overall={overallAttendance} onMark={() => setMarkingToday(true)} /> : null}
      {!focus && upcoming ? (
        <DayClasses title={describeDay(upcoming.date, now)}>
          <ClassList classes={upcoming.classes} attendance={attendance} />
        </DayClasses>
      ) : null}
      {!focus && over.length > 0 ? (
        <DayClasses title="Today">
          <ClassList classes={over} attendance={attendance} today={todayList} />
        </DayClasses>
      ) : null}
      {!focus && !upcoming && todayClasses.length === 0 ? (
        <EmptyState icon="calendar-outline" title="Add Your Weekly Classes" message="Then Home tells you what's next and whether you can skip it." action={{ label: 'Classes', onPress: () => router.push('/academics/classes') }} />
      ) : null}
    </>
  );

  const stats = [
    { label: 'Attendance', value: overallAttendance.total > 0 ? formatPercent(overallAttendance.percentage, overallAttendance.target) : NO_VALUE, onPress: () => router.push('/attendance') },
    { label: 'CGPA', value: cgpa > 0 ? cgpa.toFixed(2) : NO_VALUE, onPress: () => router.push('/gpa?tab=tracker') },
    { label: isSemesterComplete ? 'SGPA' : 'Expected SGPA', value: formatProjectedSgpa(sgpaProjection), onPress: () => router.push('/gpa?tab=goals') },
  ];
  // Three dashes say nothing to someone who has just started.
  const summary = stats.some(({ value }) => value !== NO_VALUE) ? <StatRow stats={stats} /> : null;

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[styles.scroll, summary || isWide ? null : styles.scrollToEdge]}>
      <SkyHeader
        mode={getSkyMode(now)}
        headline={headline}
        date={format(now, width / fontScale < NARROW ? 'EEE d MMM' : 'EEEE d MMMM')}
        sun={getSunPosition(todayClasses, now)}
        profile={{ name: profile?.name, avatarUri: profile?.avatarUri }}
        onOpenMenu={openDrawer}
        onAdd={() => router.push('/create')}
      />
      <View style={isWide ? styles.wideBody : styles.body}>
        <View style={isWide ? styles.wideColumn : styles.fill}>
          {isWide ? <Card padding={spacing['2xl']} style={styles.plan}>{setup ?? dayPlan}</Card> : <View style={[styles.sheet, styles.plan, summary ? null : styles.fill, { backgroundColor: colors.bg }]}>{setup ?? dayPlan}</View>}
          {isWide || !summary ? null : <View style={styles.summary}>{summary}</View>}
        </View>
        {isWide ? (
          <View style={styles.wideColumn}>
            {hasSubjects ? (
              <Card padding={0}>
                <View style={styles.cardTitle}>
                  <Text variant="h3" heading>
                    Attendance
                  </Text>
                  {overallAttendance.total > 0 ? (
                    <Text variant="detail" tone="secondary">
                      {`${formatPercent(overallAttendance.percentage, overallAttendance.target)} overall, target ${overallAttendance.target}%`}
                    </Text>
                  ) : null}
                </View>
                {sortByUrgency(attendance).map((item, index) => (
                  <View key={item.subjectId}>
                    {index > 0 ? <View style={[styles.divider, { backgroundColor: colors.divider }]} /> : null}
                    <OutlookRow attendance={item} onPress={() => router.push({ pathname: '/attendance/[id]', params: { id: item.subjectId, tab: 'attendance' } })} />
                  </View>
                ))}
              </Card>
            ) : null}
            {summary}
          </View>
        ) : null}
      </View>
      <ClassSheet item={classSheet.item} today={today} visible={classSheet.isOpen} onClose={classSheet.close} />
      <MarkTodaySheet visible={markingToday} onClose={() => setMarkingToday(false)} />
    </ScrollView>
  );
}

function partition<Item>(items: readonly Item[], matches: (item: Item) => boolean): [matching: Item[], rest: Item[]] {
  return [items.filter(matches), items.filter((item) => !matches(item))];
}

/** A day's classes under its name, close together because the sheet has no cards. */
function DayClasses({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.dayClasses}>
      <Text variant="h3" heading>
        {title}
      </Text>
      {children}
    </View>
  );
}

/** How far the white sheet rises over the hills. */
const OVERLAP = 22;

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingBottom: spacing['3xl'] },
  body: { flexGrow: 1, marginTop: -OVERLAP },
  fill: { flexGrow: 1 },
  /** The sheet runs down to the bottom bar when nothing follows it. */
  scrollToEdge: { paddingBottom: 0 },
  sheet: { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderCurve: 'continuous', paddingHorizontal: layout.gutter, paddingTop: 22, paddingBottom: spacing.sm },
  plan: { gap: spacing.md },
  summary: { gap: spacing['2xl'], paddingHorizontal: layout.cardGutter, paddingTop: spacing.lg },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: spacing.lg },
  cardTitle: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  dayClasses: { paddingTop: spacing.sm },
  wideBody: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl, marginTop: -34, paddingHorizontal: spacing['2xl'], width: '100%', maxWidth: layout.pageMaxWidth + spacing['2xl'] * 2, alignSelf: 'center' },
  wideColumn: { flex: 1, minWidth: 0, gap: spacing['2xl'] },
});
