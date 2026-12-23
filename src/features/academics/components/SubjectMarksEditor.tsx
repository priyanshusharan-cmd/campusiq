import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Screen, showToast, Text } from '@/components/ui';
import { useLeaveGuard } from '@/hooks/useLeaveGuard';
import { useGradingSettings } from '@/features/grading/hooks/useGradingSettings';
import { useLayout } from '@/hooks/useLayout';
import { useAcademicStore, useSubjectsForSemester } from '@/stores';
import { spacing } from '@/theme';
import type { Subject } from '@/types';
import { triggerHaptic } from '@/utils/haptics';
import { formatMarks } from '@/lib/assessments';
import { BASIS_WORDS, withArticle } from '../gradeWords';
import { useMarksDraft } from '../hooks/useMarksDraft';
import { describeCourse } from '../resultGrade';
import { getSgpaEffect } from '../sgpaEffect';
import { getSubjectNeeds } from '../subjectNeeds';
import { FigureSummary } from '@/components/ui/FigureSummary';
import { GradeNeeds } from './GradeNeeds';
import { MarksList } from './MarksList';
import { RulesNotice } from './RulesNotice';
import { ScoreRange } from './ScoreRange';
import { SgpaEffectSection } from './SgpaEffectSection';
import { TwoColumns } from '@/components/ui/TwoColumns';

/** Everything about one subject's marks: enter them, try out targets, and see what they lead to. */
export function SubjectMarksEditor({ subject }: { subject: Subject }) {
  const { isWide } = useLayout();
  const scheme = useAcademicStore((s) => s.gradeScheme);
  const settings = useGradingSettings();
  const semesterSubjects = useSubjectsForSemester(Number(subject.semesterId));
  const editor = useMarksDraft(subject);
  const hasProblems = Object.keys(editor.problems).length > 0;
  const leave = useLeaveGuard({ hasChanges: editor.hasChanges, save: hasProblems ? undefined : editor.save, fallback: '/gpa' });
  const [showProblems, setShowProblems] = useState(false);

  const needs = getSubjectNeeds({ ...subject, ...editor.current }, scheme, settings);
  const { expected } = needs;
  const semesterCredits = semesterSubjects.reduce((sum, { credits }) => sum + credits, 0);

  const save = () => {
    if (hasProblems) {
      setShowProblems(true);
      triggerHaptic('error');
      return;
    }
    showToast(`${subject.name} marks saved`, { label: 'Undo', onPress: editor.save() });
    leave();
  };

  const figure = (
    <FigureSummary
      value={expected ? formatMarks(expected.percent) : null}
      title={expected ? `${needs.open === 0 ? 'You have' : 'Heading for'} ${withArticle(expected.grade.gradeLetter)}` : 'No marks yet'}
      detail={expected ? `out of 100, ${BASIS_WORDS[expected.basis]}` : BASIS_WORDS.none}
    />
  );
  const range = <ScoreRange needs={needs} />;
  const marks = <MarksList editor={editor} showProblems={showProblems} />;
  const rulesNotice = <RulesNotice subject={subject} editor={editor} />;
  const consequences = (
    <>
      {needs.open > 0 ? <GradeNeeds needs={needs} scheme={scheme} /> : null}
      {expected ? <SgpaEffectSection effect={getSgpaEffect(subject.credits, semesterCredits, expected.grade, scheme)} expected={expected.percent} /> : null}
    </>
  );

  return (
    <Screen
      title={subject.name}
      subtitle={describeCourse({ code: subject.code, credits: String(subject.credits) })}
      width="page"
      footer={
        <View style={styles.footer}>
          <Text variant="bodySemiBold" tabular tone={showProblems && hasProblems ? 'danger' : 'primary'} style={styles.outcome} accessibilityLiveRegion="polite">
            {showProblems && hasProblems ? 'Check the marks in red' : expected ? `${formatMarks(expected.percent)} of 100, ${withArticle(expected.grade.gradeLetter)}` : 'No marks yet'}
          </Text>
          <Button label="Save marks" onPress={save} />
        </View>
      }
    >
      {isWide ? (
        <TwoColumns
          main={
            <>
              {figure}
              {marks}
              {rulesNotice}
            </>
          }
          side={
            <>
              {range}
              {consequences}
            </>
          }
        />
      ) : (
        <>
          <View style={styles.answer}>
            {figure}
            {range}
          </View>
          {marks}
          {consequences}
          {rulesNotice}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  answer: { gap: 14 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  outcome: { flex: 1 },
});
