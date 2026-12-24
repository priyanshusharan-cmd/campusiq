import React from 'react';
import { StyleSheet, View } from 'react-native';
import { NumberField, SwitchRow } from '@/components/form';
import { ListRow, RowGroup, Stepper } from '@/components/ui';
import { useProfileStore, useSubjectStore, useTimetableStore } from '@/stores';
import { spacing } from '@/theme';
import { actionCount } from '../../services/actionDraft';
import { countClashes, dependsOnSemester } from '../reviewProblems';
import type { Review } from '../useReview';

/** Matches what the save rules accept. */
const MAX_SEMESTER = 20;

/** Whether there is a timetable that new classes could replace. */
function useClassesInSemester(semester: number): boolean {
  const subjects = useSubjectStore((s) => s.subjects);
  const entries = useTimetableStore((s) => s.entries);
  const ids = new Set(subjects.filter(({ semesterId }) => semesterId === String(semester)).map(({ id }) => id));
  return entries.some(({ subjectId }) => ids.has(subjectId));
}

/** Where the changes go, and what they replace. */
export function ReviewOptionsCard({ review }: { review: Review }) {
  const { draft, options, problems, update, changeSemester, setReplaceWeekly, setReplaceDated } = review;
  const currentSemester = useProfileStore((s) => s.profile?.currentSemester);
  const hasOldClasses = useClassesInSemester(options.semester);
  const onlyMarksAttendance = draft.attendance.length + draft.attendanceRanges.length === actionCount(draft);
  if (!dependsOnSemester(draft) || (onlyMarksAttendance && options.semester === currentSemester)) return null;
  const clashes = countClashes(problems);
  const addingNote = clashes === 0 ? 'Now: added to your old classes' : `Now: ${clashes} new ${clashes === 1 ? 'class clashes' : 'classes clash'} with old ones`;
  // A marksheet of an earlier semester is normal, a timetable of another one is easily a mistake.
  const isElsewhere = draft.classes.length + draft.subjects.length > 0 && currentSemester !== undefined && options.semester !== currentSemester;
  const hasReportedTotal = draft.reportedSgpa !== null && draft.results.length === 0;

  return (
    <RowGroup>
      <ListRow title="Semester" subtitle={isElsewhere ? `You are in semester ${currentSemester}, so you won't see these classes and subjects yet` : undefined} subtitleTone="danger" trailing={<Stepper label="semester" min={1} max={MAX_SEMESTER} value={options.semester} onChange={changeSemester} />} />
      {draft.classes.length > 0 && hasOldClasses ? (
        <SwitchRow title="Replace My Timetable" subtitle={options.replaceWeekly ? 'Your old weekly classes are removed' : addingNote} value={options.replaceWeekly} onChange={setReplaceWeekly} />
      ) : null}
      {draft.classes.length > 0 && hasOldClasses && options.replaceWeekly ? (
        <SwitchRow title="Replace Extra Classes Too" subtitle="The ones on a single date" value={options.replaceDated} onChange={setReplaceDated} />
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
