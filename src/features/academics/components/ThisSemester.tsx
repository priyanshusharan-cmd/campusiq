import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyState, Text } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { layout } from '@/theme';
import { formatEstimate } from '@/lib/sgpaProjection';
import { describeProjection } from '../gradeWords';
import type { SemesterOutlook } from '../hooks/useSemesterOutlook';
import type { TargetPlan } from '../hooks/useTargetPlan';
import type { SubjectNeeds } from '../subjectNeeds';
import { CgpaRow } from './CgpaRow';
import { FigureSummary } from '@/components/ui/FigureSummary';
import { GradeTools } from './GradeTools';
import { PlanCard } from './PlanCard';
import { SemesterResults } from './SemesterResults';
import { SubjectForecasts } from './SubjectForecasts';
import { TwoColumns } from '@/components/ui/TwoColumns';

/** How to read the bars. */
function describeBars(needs: readonly SubjectNeeds[]): string {
  const openSubjects = needs.filter(({ open }) => open > 0);
  if (openSubjects.length === 0) return 'The circle is your total out of 100.';
  const onlyFinalsLeft = openSubjects.every(({ lastTest }) => lastTest !== null);
  return `The circle is where you are heading out of 100. Blue is what you could still gain in ${onlyFinalsLeft ? 'the final exam' : 'the marks still to come'}.`;
}

interface ThisSemesterProps {
  outlook: SemesterOutlook;
  targetPlan: TargetPlan;
  onShowAll: () => void;
}

/** Where this semester is heading and what the student has to score. */
export function ThisSemester({ outlook, targetPlan, onShowAll }: ThisSemesterProps) {
  const router = useRouter();
  const { isWide } = useLayout();
  const { number, subjects, projection, needs, isFinished } = outlook;
  const cgpa = <CgpaRow onPress={onShowAll} />;
  const openSubject = (id: string) => router.push({ pathname: '/subject-detail', params: { id } });

  if (subjects.length === 0 && !isFinished) {
    return (
      <>
        <EmptyState
          icon="school-outline"
          title="No subjects yet"
          message={`Add your semester ${number} subjects and their marks to see what you need in the finals.`}
          action={{ label: 'Add a subject', onPress: () => router.push('/create-subject') }}
        />
        {cgpa}
      </>
    );
  }

  const answer = isFinished ? (
    <View style={styles.answer}>
      <FigureSummary value={projection.value?.toFixed(2) ?? null} title={`Semester ${number} SGPA`} detail="your final result" />
      <SemesterResults outlook={outlook} />
    </View>
  ) : (
    <View style={styles.answer}>
      <FigureSummary value={projection.value === null ? null : formatEstimate(projection.value)} title="Expected SGPA" detail={describeProjection(projection)} />
      <SubjectForecasts needs={needs} onOpenSubject={openSubject} />
      <Text variant="small" tone="secondary" style={styles.note}>
        {describeBars(needs)}
      </Text>
    </View>
  );
  // With every mark in there is nothing left to plan.
  const plan = projection.best !== null && projection.basis !== 'final' ? <PlanCard targetPlan={targetPlan} onOpenSubject={openSubject} /> : null;
  const tools = <GradeTools outlook={outlook} />;

  if (isWide) {
    return <TwoColumns main={<>{answer}{cgpa}</>} side={<>{plan}{tools}</>} />;
  }
  return (
    <>
      <View style={styles.answer}>
        {answer}
        {cgpa}
      </View>
      {plan}
      {tools}
    </>
  );
}

const styles = StyleSheet.create({
  /** The number, its subjects and the CGPA read as one answer, so they sit closer than other blocks. */
  answer: { gap: 14 },
  note: { marginTop: -2, paddingHorizontal: layout.gutter - layout.cardGutter },
});
