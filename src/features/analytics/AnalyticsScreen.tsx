import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Button, EmptyState, Screen, showToast } from '@/components/ui';
import { shareReport } from '@/lib/pdfGenerator';
import { usePerformanceReport } from '@/features/academics/hooks/usePerformanceReport';
import { buildAnalyticsReport, combineReports } from './analyticsReport';
import { AttendanceTab } from './components/AttendanceTab';
import { GradesTab } from './components/GradesTab';
import { MarksTab } from './components/MarksTab';
import { OverviewTab } from './components/OverviewTab';
import { useAnalytics } from './hooks/useAnalytics';
import { SegmentedControl } from '@/components/form';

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
  const buildPerformance = usePerformanceReport(analytics.outlook);
  const [tab, setTab] = useState<AnalyticsTab>('overview');
  const [isSharing, setIsSharing] = useState(false);
  // Results stay readable between semesters, when there are no subjects yet.
  const needsSubjects = analytics.outlook.subjects.length === 0 && tab !== 'grades';
  const { content: Content } = TABS[tab];

  const savePdf = async () => {
    setIsSharing(true);
    try {
      await shareReport(combineReports(buildPerformance(), buildAnalyticsReport(analytics)));
    } catch {
      showToast("The PDF couldn't be created. Try again.");
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <Screen title="Analytics" width="page" actions={needsSubjects ? null : <Button label="Save as PDF" variant="secondary" size="sm" loading={isSharing} onPress={() => void savePdf()} />}>
      <SegmentedControl accessibilityLabel="What to compare" options={TAB_ORDER.map((value) => ({ value, label: TABS[value].label }))} value={tab} onChange={setTab} />
      {needsSubjects ? (
        <EmptyState
          icon="trending-up-outline"
          title="Nothing to show yet"
          message="Add this semester's subjects. Their marks and attendance appear here as charts."
          action={{ label: 'Subjects', onPress: () => router.push('/academics/subjects') }}
        />
      ) : (
        <Content analytics={analytics} />
      )}
    </Screen>
  );
}

