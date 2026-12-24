import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SegmentedControl, type SegmentOption } from '@/components/form';
import { WeatherIcon } from '@/components/sky';
import { Card, Section, Stepper, Text } from '@/components/ui';
import { spacing } from '@/theme';
import type { SubjectAttendance } from '@/types';
import { describeWhatIf, type WhatIfPlan } from '../subjectAnswer';

const PLANS: readonly SegmentOption<WhatIfPlan>[] = [
  { value: 'miss', label: 'I Miss' },
  { value: 'attend', label: 'I Attend' },
];

const MAX_CLASSES = 40;

/** Tries out missing or attending some classes. Nothing is saved. */
export function WhatIfSection({ attendance }: { attendance: SubjectAttendance }) {
  const [plan, setPlan] = useState<WhatIfPlan>('miss');
  const [count, setCount] = useState(1);
  const { weather, title, detail } = describeWhatIf(attendance, plan, count);

  return (
    <Section title="What If">
      <Card style={styles.card}>
        <SegmentedControl accessibilityLabel="What if" options={PLANS} value={plan} onChange={setPlan} />
        <View style={styles.count}>
          <Stepper label="classes" value={count} onChange={setCount} min={1} max={MAX_CLASSES} />
          <Text style={styles.text}>{count === 1 ? 'more class' : 'more classes in a row'}</Text>
        </View>
        <View accessibilityLiveRegion="polite" style={styles.result}>
          <WeatherIcon weather={weather} size={44} />
          <View style={styles.text}>
            <Text variant="h3">{title}</Text>
            <Text tone="secondary">{detail}</Text>
          </View>
        </View>
      </Card>
    </Section>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  count: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  result: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  text: { flex: 1, minWidth: 0 },
});
