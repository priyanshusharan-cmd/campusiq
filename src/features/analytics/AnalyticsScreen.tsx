import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Button, Chip, EmptyState, Screen, showToast } from '@/components/ui';
import { shareReport } from '@/lib/pdfGenerator';
import { spacing } from '@/theme';
import { buildAnalyticsReport } from './analyticsReport';
import { AttendanceTab } from './components/AttendanceTab';
import { GradesTab } from './components/GradesTab';
import { MarksTab } from './components/MarksTab';
import { OverviewTab } from './components/OverviewTab';
import { useAnalytics } from './hooks/useAnalytics';

const TABS = {
  overview: { label: 'Overview', content: OverviewTab },
  marks: { label: 'Marks', content: MarksTab },
  grades: { label: 'Grades', content: GradesTab },
  attendance: { label: 'Attendance', content: AttendanceTab },
} as const;

type AnalyticsTab = keyof typeof TABS;
const TAB_ORDER: readonly AnalyticsTab[] = ['overview', 'marks', 'grades', 'attendance'];

export default function AnalyticsScreen() {
  const router = useRouter();
  const analytics = useAnalytics();
  const [tab, setTab] = useState<AnalyticsTab>('overview');
  const [isSharing, setIsSharing] = useState(false);
  // Results stay readable between semesters, when there are no subjects yet.
  const needsSubjects = analytics.outlook.subjects.length === 0 && tab !== 'grades';
  const { content: Content } = TABS[tab];

  const savePdf = async () => {
    setIsSharing(true);
    try {
      await shareReport(buildAnalyticsReport(analytics));
    } catch {
      showToast("The PDF couldn't be created. Try again.");
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <Screen title="Analytics" width="page" actions={<Button label="Save as PDF" variant="secondary" size="sm" loading={isSharing} onPress={() => void savePdf()} />}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={styles.tabRow}>
        {TAB_ORDER.map((id) => (
          <Chip key={id} label={TABS[id].label} selected={id === tab} onPress={() => setTab(id)} />
        ))}
      </ScrollView>
      {needsSubjects ? (
        <EmptyState
          icon="trending-up-outline"
          title="Nothing to show yet"
          message="Add this semester's subjects. Their marks and attendance appear here as charts."
          action={{ label: 'Add a subject', onPress: () => router.push('/create-subject') }}
        />
      ) : (
        <Content analytics={analytics} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexGrow: 0 },
  tabRow: { gap: spacing.sm },
});
