import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActionMenu, Button, IconButton, RowGroup, Screen, Section, showToast } from '@/components/ui';
import { useLeaveGuard } from '@/features/grading/hooks/useLeaveGuard';
import { deleteSubject } from '@/features/subjects/deleteSubject';
import { countOf } from '@/features/subjects/subjectData';
import { getGPALabel } from '@/lib/gradeUtils';
import { hasGradedCourse, summarizeScorecard } from '@/lib/scorecardRows';
import { useAcademicStore, useSettingsStore, useSubjectStore } from '@/stores';
import { confirmAction } from '@/utils/confirm';
import { triggerHaptic } from '@/utils/haptics';
import { useScorecardDraft, type ScorecardEditor as Editor } from '../hooks/useScorecardDraft';
import { resultFromMarks } from '../scorecardDraft';
import { FigureSummary } from './FigureSummary';
import { ReportedTotalForm } from './ReportedTotalForm';
import { ScorecardRow } from './ScorecardRow';
import { ScorecardRowSheet } from './ScorecardRowSheet';

/** The SGPA while typing, and what it covers. */
function getSummary({ rows, reported }: Editor, passingMarks: number) {
  const { sgpa, totalCredits, backlogCount } = summarizeScorecard(rows, passingMarks);
  const isReported = sgpa === undefined && reported.sgpa !== undefined;
  const value = sgpa ?? reported.sgpa;
  if (value === undefined) return { value: null, title: 'No results yet', detail: 'type the SGPA or your marks below' };
  const missing = isReported ? 0 : rows.filter((row) => Number(row.credits) > 0 && row.totalMarks === '' && row.gradePoint === '').length;
  const parts = [
    countOf(isReported ? (reported.credits ?? 0) : totalCredits, 'credit'),
    backlogCount > 0 ? countOf(backlogCount, 'backlog') : null,
    missing > 0 ? `${countOf(missing, 'result')} missing` : null,
  ];
  return { value: value.toFixed(2), title: `${isReported ? 'Reported SGPA' : 'SGPA'}, ${getGPALabel(value).toLowerCase()}`, detail: parts.filter(Boolean).join(', ') };
}

function getRowsNote({ rows, isPrefilled }: Editor): string {
  if (rows.length === 0) return 'Their marks work out the SGPA for you.';
  return isPrefilled ? 'Filled in from your marks. Press Save to keep them.' : 'Marks are out of 100. You can save now and add missing ones later.';
}

/** The results of one semester. */
export function ScorecardEditor({ number }: { number: number }) {
  const router = useRouter();
  const editor = useScorecardDraft(number);
  const { rows, problems, hiddenCount } = editor;
  const hasProblems = Boolean(problems.sgpa || problems.credits) || Object.keys(problems.rows).length > 0;
  const leave = useLeaveGuard({ hasChanges: editor.hasChanges, save: hasProblems ? undefined : editor.save, fallback: '/gpa?tab=tracker' });
  const scheme = useAcademicStore((s) => s.gradeScheme);
  const passingMarks = useSettingsStore((s) => s.passingMarks);
  const subjects = useSubjectStore((s) => s.subjects);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showProblems, setShowProblems] = useState(false);

  const editing = rows.find(({ id }) => id === editingId) ?? null;
  const editedSubject = subjects.find(({ id }) => id === editingId);
  const closeSheet = () => setEditingId(null);
  const addSubject = () => router.push({ pathname: '/create-subject', params: { targetSemester: String(number) } });
  const importSubjects = () => router.push({ pathname: '/import-subjects', params: { targetSemester: String(number) } });

  const save = () => {
    if (hasProblems) {
      setShowProblems(true);
      triggerHaptic('error');
      return;
    }
    showToast(`Semester ${number} saved`, { label: 'Undo', onPress: editor.save() });
    leave();
  };
  const clearAll = async () => {
    const confirmed = await confirmAction({
      title: 'Clear all results?',
      message: `This empties the marks and grades of ${countOf(rows.length, 'subject')} on this screen. Nothing changes until you save.`,
      confirmLabel: 'Clear results',
      destructive: true,
    });
    if (confirmed) editor.clearResults();
  };
  const removeRow = (id: string, name: string) => {
    closeSheet();
    showToast(`${name} taken off this scorecard`, { label: 'Undo', onPress: editor.removeRow(id) });
  };

  const results = (
    <Section title={rows.length > 0 ? countOf(rows.length, 'subject') : 'Or add results by subject'} action={{ label: 'Add subject', onPress: addSubject }} footnote={getRowsNote(editor)}>
      {rows.length > 0 ? (
        <RowGroup>
          {rows.map((row) => (
            <ScorecardRow
              key={row.id}
              row={row}
              scheme={scheme}
              passingMarks={passingMarks}
              problem={showProblems ? problems.rows[row.id] : undefined}
              onChangeMarks={(marks) => editor.editRow(row.id, resultFromMarks(marks, scheme))}
              onEdit={() => setEditingId(row.id)}
            />
          ))}
        </RowGroup>
      ) : null}
      {hiddenCount > 0 ? <Button label={`Bring back ${countOf(hiddenCount, 'subject')} taken off`} variant="quiet" onPress={editor.showHidden} /> : null}
    </Section>
  );
  // Typing a total is the quickest way to add a semester, until there are results that say more.
  const total = hasGradedCourse(rows) ? null : (
    <ReportedTotalForm title={rows.length > 0 ? 'Or just the total' : 'From your marksheet'} reported={editor.reported} onChange={editor.setReported} problems={showProblems ? problems : {}} />
  );

  return (
    <Screen
      title={`Semester ${number}`}
      actions={<IconButton icon="ellipsis-horizontal" label="More for this semester" onPress={() => setIsMenuOpen(true)} />}
      footer={<Button label="Save" block onPress={save} />}
    >
      <FigureSummary {...getSummary(editor, passingMarks)} />

      {rows.length === 0 ? (
        <>
          {total}
          {results}
        </>
      ) : (
        <>
          {results}
          {total}
        </>
      )}

      <ScorecardRowSheet
        row={editing}
        scheme={scheme}
        onChange={(changes) => editing && editor.editRow(editing.id, changes)}
        onRemove={() => editing && removeRow(editing.id, editing.name)}
        onDeleteSubject={editedSubject && (() => void deleteSubject(editedSubject, closeSheet))}
        onClose={closeSheet}
      />
      <ActionMenu
        visible={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        title={`Semester ${number}`}
        actions={[
          { label: 'Add a subject', icon: 'add-outline', onPress: addSubject },
          { label: 'Import subjects', description: 'From your college or a file', icon: 'download-outline', onPress: importSubjects },
          { label: 'Clear all results', icon: 'refresh-outline', destructive: true, disabled: rows.length === 0, onPress: () => void clearAll() },
        ]}
      />
    </Screen>
  );
}
