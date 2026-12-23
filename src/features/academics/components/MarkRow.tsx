import NativeSlider from '@react-native-community/slider';
import React, { useRef } from 'react';
import { Pressable, StyleSheet, View, type TextInput } from 'react-native';
import { Icon, Text } from '@/components/ui';
import { MIN_TOUCH, spacing, useTheme } from '@/theme';
import type { AssessmentComponent } from '@/types';
import { triggerHaptic } from '@/utils/haptics';
import { formatMarks } from '../assessments';
import { formatWholeMarks } from '../gradeWords';
import { typeMark, type TestDraft } from '../marksDraft';
import { MarkInput } from './MarkInput';

interface MarkRowProps {
  test: AssessmentComponent;
  draft: TestDraft;
  /** The share of marks to expect while there is neither a mark nor a target, from 0 to 1. */
  pace: number | null;
  problem?: string;
  onChange: (draft: TestDraft) => void;
}

const STEP = 0.5;

function describeState({ isDone, marks }: TestDraft, pace: number | null): string {
  if (isDone) return 'I have this mark';
  if (marks !== undefined) return "I'm aiming for this";
  return pace === null ? 'No mark yet' : 'Estimate';
}

/** One test: its mark by typing or dragging, and a tick once the student has it. */
export function MarkRow({ test, draft, pace, problem, onChange }: MarkRowProps) {
  const { colors } = useTheme();
  const field = useRef<TextInput>(null);
  const { isDone, marks } = draft;
  const { name, maxMarks, weight } = test;
  const estimate = pace === null ? undefined : pace * maxMarks;
  const shown = Math.min(marks ?? estimate ?? 0, maxMarks);
  // Only worth saying when a paper out of 100 counts for less, or more.
  const contribution = maxMarks !== weight && maxMarks > 0 ? `adds ${formatMarks((shown / maxMarks) * weight)} of ${formatMarks(weight)}` : null;
  const accent = marks === undefined ? colors.cloud : colors.primary;

  const toggleDone = () => {
    triggerHaptic('selection');
    onChange({ isDone: !isDone, marks });
    if (!isDone && marks === undefined) field.current?.focus();
  };

  return (
    <View style={styles.row}>
      <View style={styles.top}>
        <Pressable
          role="checkbox"
          accessibilityLabel={`I have my ${name} mark`}
          aria-checked={isDone}
          onPress={toggleDone}
          style={({ pressed }) => [styles.toggle, pressed ? styles.pressed : null]}
        >
          <Icon name={isDone ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={isDone ? colors.primary : colors.textTertiary} />
          <View style={styles.names}>
            <Text variant="bodySemiBold">{name}</Text>
            <Text variant="small" tone={problem ? 'danger' : 'secondary'} accessibilityLiveRegion={problem ? 'polite' : 'none'}>
              {problem ?? [describeState(draft, pace), contribution].filter(Boolean).join(', ')}
            </Text>
          </View>
        </Pressable>
        <MarkInput
          ref={field}
          label={`${name} marks, out of ${formatMarks(maxMarks)}`}
          value={marks}
          onChange={(value) => onChange(typeMark(draft, value))}
          placeholder={estimate === undefined ? '–' : formatWholeMarks(estimate)}
          hasProblem={problem !== undefined}
        />
        <Text variant="small" tone="secondary" tabular style={styles.max}>
          of {formatMarks(maxMarks)}
        </Text>
      </View>
      <NativeSlider
        style={styles.slider}
        minimumValue={0}
        maximumValue={maxMarks}
        step={STEP}
        value={shown}
        onValueChange={(value) => onChange({ isDone, marks: value })}
        minimumTrackTintColor={accent}
        maximumTrackTintColor={colors.track}
        thumbTintColor={accent}
        accessibilityLabel={`${name} marks`}
        accessibilityValue={{ min: 0, max: maxMarks, now: shown, text: `${formatMarks(shown)} of ${formatMarks(maxMarks)}` }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xs },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  toggle: { flex: 1, minWidth: 0, minHeight: MIN_TOUCH, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  names: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.6 },
  max: { minWidth: 38 },
  slider: { height: MIN_TOUCH },
});
