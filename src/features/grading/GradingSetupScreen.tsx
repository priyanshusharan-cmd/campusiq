import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { SegmentedControl, type SegmentOption } from '@/components/form';
import { Button, Screen, showToast, Text } from '@/components/ui';
import { joinWithAnd } from '@/features/subjects/subjectData';
import { layout } from '@/theme';
import { triggerHaptic } from '@/utils/haptics';
import { GradeScaleForm } from './components/GradeScaleForm';
import { LostMarksSheet } from './components/LostMarksSheet';
import { MarkingRulesForm } from './components/MarkingRulesForm';
import { PassMarkForm } from './components/PassMarkForm';
import { useGradingDraft, type GradingSection } from './hooks/useGradingDraft';
import { useLeaveGuard } from './hooks/useLeaveGuard';

const SECTIONS: readonly SegmentOption<GradingSection>[] = [
  { value: 'theory', label: 'Theory' },
  { value: 'lab', label: 'Lab' },
  { value: 'scale', label: 'Grades' },
  { value: 'pass', label: 'Pass' },
];

const INTRO: Record<GradingSection, string> = {
  theory: 'For subjects without a lab.',
  lab: 'For subjects with a lab.',
  scale: 'Which marks earn which grade.',
  pass: 'When a course counts as passed.',
};

export default function GradingSetupScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const editor = useGradingDraft();
  const [showProblems, setShowProblems] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);

  const section = SECTIONS.find(({ value }) => value === params.section)?.value ?? 'theory';
  const showSection = (next: GradingSection) => router.setParams({ section: next });
  const { draft, update, change, problemSection } = editor;
  const losesMarks = change !== null && change.losses.length > 0;
  const leave = useLeaveGuard({ hasChanges: editor.hasChanges, save: problemSection || losesMarks ? undefined : editor.save, fallback: '/gpa' });
  const untouched = change?.untouched ?? [];

  const commit = () => {
    setIsReviewing(false);
    showToast('Grading setup saved', { label: 'Undo', onPress: editor.save() });
    leave();
  };
  const save = () => {
    if (problemSection) {
      setShowProblems(true);
      showSection(problemSection);
      triggerHaptic('error');
    } else if (losesMarks) {
      setIsReviewing(true);
    } else {
      commit();
    }
  };

  return (
    <Screen
      title="Grading setup"
      subtitle={INTRO[section]}
      footer={
        <>
          {showProblems && problemSection === section ? (
            <Text variant="small" tone="danger" align="center" accessibilityLiveRegion="polite">
              Something here needs fixing before you can save.
            </Text>
          ) : null}
          <Button label="Save" block onPress={save} />
        </>
      }
    >
      <SegmentedControl options={SECTIONS} value={section} onChange={showSection} accessibilityLabel="Rules to edit" />
      {section === 'theory' || section === 'lab' ? (
        <>
          <MarkingRulesForm key={section} rules={draft[section]} isLab={section === 'lab'} onChange={(rules) => update({ [section]: rules })} showProblems={showProblems} />
          <Text variant="small" tone="secondary" style={styles.note}>
            {untouched.length > 0
              ? `${joinWithAnd(untouched)} ${untouched.length === 1 ? 'has its own tests and stays' : 'have their own tests and stay'} as they are.`
              : "Changes apply to this semester's subjects. Marks you have entered stay."}
          </Text>
        </>
      ) : null}
      {section === 'scale' ? <GradeScaleForm rows={draft.scale} onChange={(scale) => update({ scale })} /> : null}
      {section === 'pass' ? <PassMarkForm passMark={draft.passMark} scale={draft.scale} onChange={(passMark) => update({ passMark })} showProblems={showProblems} /> : null}
      <LostMarksSheet visible={isReviewing} losses={change?.losses ?? []} onConfirm={commit} onClose={() => setIsReviewing(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { paddingHorizontal: layout.gutter - layout.cardGutter },
});
