import { usePreventRemove } from 'expo-router/react-navigation';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Disclosure, ListRow, RowGroup, Screen, Section, Text } from '@/components/ui';
import { FigureSummary } from '@/components/ui/FigureSummary';
import { spacing } from '@/theme';
import { triggerHaptic } from '@/utils/haptics';
import { actionCount, type AcademicActionDraft } from '../services/actionDraft';
import { actionSnapshot, restoreSnapshot } from '../services/applyAcademicActions';
import { BatchCard } from './components/BatchCard';
import { LabMatchCard } from './components/LabMatchCard';
import { NotesCard } from './components/NotesCard';
import { ReviewOptionsCard } from './components/ReviewOptionsCard';
import { RowEditor, type OpenRow } from './components/RowEditor';
import { confirmLabMatch, countClashes, toReadable, type LabMatch, type RowProblem } from './reviewProblems';
import { describeProblem, describeRow } from './reviewRows';
import { describeContents } from './reviewSections';
import { groupRows } from './rowGroups';
import { useReview } from './useReview';
import { countOf } from '@/lib/subjectData';

interface ReviewScreenProps {
  draft: AcademicActionDraft;
  onChangeDraft: (draft: AcademicActionDraft) => void;
  onClose: () => void;
  /** `undo` puts everything back as it was before saving. */
  onSaved: (draft: AcademicActionDraft, summary: string, undo: () => void) => void;
}

/** Everything the assistant wants to change: what needs a look first, then the rest. Nothing is saved before the button. */
export function ReviewScreen({ draft: initial, onChangeDraft, onClose, onSaved }: ReviewScreenProps) {
  const review = useReview(initial, onChangeDraft);
  const { draft, saved, options, problems, batches, labMatches, summary, blocker } = review;
  const [open, setOpen] = useState<(OpenRow & { isNew?: boolean }) | null>(null);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Android Back and the back gesture return to the chat instead of closing it.
  usePreventRemove(true, onClose);

  const total = actionCount(draft);
  const questions = problems.length + labMatches.length + (batches.length > 0 ? 1 : 0);
  // Clashes with the old timetable have one answer, not one for each class.
  const canReplaceOld = !options.replaceWeekly && countClashes(problems) > 1;
  const isProblem = ({ section, index }: OpenRow) => problems.some((problem) => problem.section === section && problem.index === index);
  const editMatch = ({ label }: LabMatch) => setOpen({ section: 'classes', index: draft.classes.findIndex(({ mappedFrom }) => mappedFrom === label) });
  const add = (section: 'subjects' | 'classes') => setOpen({ section, index: review.addRow(section), isNew: true });
  const cancelEdit = () => {
    // A row that was only just added and never filled in would be left as a problem.
    if (open?.isNew) review.removeRow(open.section, open.index);
    setOpen(null);
  };
  const save = () => {
    if (blocker) {
      triggerHaptic('error');
      return setSaveError(toReadable(blocker));
    }
    try {
      const before = actionSnapshot();
      onSaved(draft, review.save(), () => restoreSnapshot(before));
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'The changes could not be saved. Nothing was changed.');
    }
  };

  const renderRow = ({ section, index }: OpenRow, problem?: RowProblem) => {
    const { title, note } = describeRow(draft, section, index, saved);
    return <ListRow key={`${section}-${index}`} title={title} subtitle={problem ? describeProblem(draft, problem) : note} subtitleTone={problem ? 'danger' : 'secondary'} accessibilityHint="Opens it to edit or leave out" onPress={() => setOpen({ section, index })} />;
  };

  return (
    <Screen
      title="Check Changes"
      onBack={onClose}
      contentStyle={styles.content}
      footer={
        <>
          {saveError ? (
            <Text variant="small" tone="danger" accessibilityLiveRegion="polite">
              {saveError}
            </Text>
          ) : null}
          {batches.length > 0 ? (
            <Text variant="small" tone="secondary" align="center">
              Choose your batch above. Then you can save.
            </Text>
          ) : canReplaceOld ? (
            <Button label="Replace My Old Timetable" size="lg" block onPress={() => review.setReplaceWeekly(true)} />
          ) : problems.length > 0 ? (
            <Button label={`Fix ${countOf(problems.length, 'problem')} First`} size="lg" block onPress={() => setOpen({ section: problems[0].section, index: problems[0].index })} />
          ) : (
            <Button label={total === 1 ? 'Save This Change' : `Save All ${total}`} size="lg" block disabled={total === 0} onPress={save} />
          )}
        </>
      }
    >
      <FigureSummary
        value={String(questions > 0 ? questions : total)}
        title={questions > 0 ? (questions === 1 ? 'needs a look' : 'need a look') : 'ready to save'}
        detail={describeContents(draft) || 'Nothing left to save'}
      />
      <ReviewOptionsCard review={review} />
      {batches.length > 0 ? <BatchCard batches={batches} onChoose={review.chooseBatch} /> : null}
      {draft.notes?.length ? <NotesCard notes={draft.notes} /> : null}
      {labMatches.map((match) => (
        <LabMatchCard key={`${match.label}-${match.subject}`} match={match} onConfirm={() => review.update(confirmLabMatch(draft, match))} onCorrect={() => editMatch(match)} />
      ))}
      {problems.length > 0 ? (
        <Section title="Needs a Look" action={{ label: onlyProblems ? 'Show All' : 'Only These', onPress: () => setOnlyProblems(!onlyProblems) }}>
          <RowGroup>{problems.map((problem) => renderRow(problem, problem))}</RowGroup>
        </Section>
      ) : null}
      {onlyProblems && problems.length > 0
        ? null
        : groupRows(draft).map(({ title, section, rows }) => {
            const good = rows.filter((index) => !isProblem({ section, index }));
            return good.length > 0 ? (
              <Section key={title} title={title}>
                <RowGroup>{good.map((index) => renderRow({ section, index }))}</RowGroup>
              </Section>
            ) : null;
          })}
      {draft.subjects.length + draft.classes.length > 0 ? (
        <View style={styles.add}>
          <Button label="Add a Subject" icon="add" variant="secondary" size="sm" onPress={() => add('subjects')} />
          {draft.classes.length > 0 ? <Button label="Add a Class" icon="add" variant="secondary" size="sm" onPress={() => add('classes')} /> : null}
        </View>
      ) : null}
      {summary.length > 0 || draft.message ? (
        <RowGroup>
          {summary.length > 0 ? (
            <Disclosure title="Exactly What Will Change">
              {summary.map((line, index) => (
                <Text key={index} variant="small" tone="secondary">
                  {line}
                </Text>
              ))}
            </Disclosure>
          ) : null}
          {draft.message ? (
            <Disclosure title="Note from the Assistant">
              <Text tone="secondary">{draft.message}</Text>
            </Disclosure>
          ) : null}
        </RowGroup>
      ) : null}
      {open && draft[open.section][open.index] ? (
        <RowEditor
          key={`${open.section}-${open.index}`}
          review={review}
          row={open}
          title={describeRow(draft, open.section, open.index, saved).title}
          problem={problems.find((problem) => problem.section === open.section && problem.index === open.index)?.message}
          onDone={() => {
            setOpen(null);
            setSaveError(null);
          }}
          onCancel={cancelEdit}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  add: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
