import { useRouter } from 'expo-router';
import React from 'react';
import { ListRow, RowGroup, showToast } from '@/components/ui';
import { usePerformanceReport } from '@/features/academics/hooks/usePerformanceReport';
import type { SemesterOutlook } from '../hooks/useSemesterOutlook';

/** Ways on from the plan: the rules behind it, charts, and a copy to keep. */
export function GradeTools({ outlook }: { outlook: SemesterOutlook }) {
  const router = useRouter();
  const shareReport = usePerformanceReport(outlook);

  return (
    <RowGroup>
      <ListRow icon="options-outline" title="Grading setup" onPress={() => router.push('/grading-setup')} />
      <ListRow icon="trending-up-outline" title="Analytics" onPress={() => router.push('/analytics')} />
      <ListRow icon="document-outline" title="Save as PDF" onPress={() => void shareReport().catch(() => showToast("The PDF couldn't be created. Try again."))} />
    </RowGroup>
  );
}
