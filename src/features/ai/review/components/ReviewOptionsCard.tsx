import React from 'react';
import { StyleSheet, View } from 'react-native';
import { NumberField, SwitchRow } from '@/components/form';
import { ListRow, RowGroup, Stepper } from '@/components/ui';
import { spacing } from '@/theme';
import { countClashes, dependsOnSemester } from '../reviewProblems';
import type { Review } from '../useReview';

/** Matches what the save rules accept. */
const MAX_SEMESTER = 20;

/** Where the changes go, and what they replace. */
export function ReviewOptionsCard({ review }: { review: Review }) {
  const { draft, options, problems, update, changeSemester, setReplaceWeekly, setReplaceDated } = review;
  if (!dependsOnSemester(draft)) return null;
  const clashes = countClashes(problems);
  const addingNote = clashes === 0 ? 'Now: added to your old classes' : `Now: ${clashes} new ${clashes === 1 ? 'class clashes' : 'classes clash'} with old ones`;
  const hasReportedTotal = draft.reportedSgpa !== null && draft.results.length === 0;

  return (
    <RowGroup>
      <ListRow title="Semester" trailing={<Stepper label="semester" min={1} max={MAX_SEMESTER} value={options.semester} onChange={changeSemester} />} />
      {draft.classes.length > 0 ? (
        <SwitchRow title="Replace my timetable" subtitle={options.replaceWeekly ? 'Your old weekly classes are removed' : addingNote} value={options.replaceWeekly} onChange={setReplaceWeekly} />
      ) : null}
      {draft.classes.length > 0 && options.replaceWeekly ? (
        <SwitchRow title="Replace extra classes too" subtitle="The ones on a single date" value={options.replaceDated} onChange={setReplaceDated} />
      ) : null}
      {hasReportedTotal ? (
        <View style={styles.totals}>
          <NumberField label="SGPA" max={10} decimals={2} value={draft.reportedSgpa ?? undefined} onChange={(reportedSgpa) => update({ ...draft, reportedSgpa: reportedSgpa ?? null })} containerStyle={styles.total} />
          <NumberField label="Credits" max={100} decimals={1} value={draft.reportedCredits ?? undefined} onChange={(reportedCredits) => update({ ...draft, reportedCredits: reportedCredits ?? null })} containerStyle={styles.total} />
        </View>
      ) : null}
    </RowGroup>
  );
}

const styles = StyleSheet.create({
  totals: { flexDirection: 'row', gap: spacing.md, padding: spacing.lg },
  total: { flex: 1 },
});
