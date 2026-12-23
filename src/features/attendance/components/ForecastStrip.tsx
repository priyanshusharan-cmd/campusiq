import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { WeatherIcon } from '@/components/sky';
import { Text } from '@/components/ui';
import type { Weather } from '@/lib/forecast';
import { useCurrentMinute } from '@/stores';
import { layout, radius, spacing, useTheme } from '@/theme';
import type { SubjectAttendance } from '@/types';
import { formatPercent } from '@/lib/percent';
import type { ForecastStep } from '../recovery';

interface ForecastStripProps {
  attendance: SubjectAttendance;
  steps: readonly ForecastStep[];
}

/** More steps than this are summed up in the middle, so the class that reaches the target stays close. */
const MAX_STEPS = 7;
const STEPS_BEFORE_GAP = 5;

function getDayLabel(date: string, now: Date): string {
  const day = parseISO(date);
  const ahead = differenceInCalendarDays(day, now);
  if (ahead === 0) return 'Today';
  return format(day, ahead < 7 ? 'EEE' : 'd MMM');
}

/** What attendance becomes after each of the next classes, like the days in a weather app. */
export function ForecastStrip({ attendance, steps }: ForecastStripProps) {
  const now = useCurrentMinute();
  const { percentage, target } = attendance;
  const isLong = steps.length > MAX_STEPS;
  const first = isLong ? steps.slice(0, STEPS_BEFORE_GAP) : steps;
  const last = isLong ? steps[steps.length - 1] : null;
  const skipped = steps.length - STEPS_BEFORE_GAP - 1;

  const renderStep = (step: ForecastStep) => (
    <Step key={`${step.date}-${step.entryId}`} label={getDayLabel(step.date, now)} weather={step.weather} percent={formatPercent(step.percentage, target)} />
  );

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.strip}>
      <Step label="Now" weather="rain" percent={formatPercent(percentage, target)} isCurrent />
      {first.map(renderStep)}
      {last ? (
        <>
          <View style={styles.gap}>
            <Text variant="smallMedium" tone="secondary" align="center">
              {`${skipped} more`}
            </Text>
          </View>
          {renderStep(last)}
        </>
      ) : null}
    </ScrollView>
  );
}

function Step({ label, weather, percent, isCurrent = false }: { label: string; weather: Weather; percent: string; isCurrent?: boolean }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel={`${label}, ${percent}`} style={[styles.step, isCurrent ? { backgroundColor: colors.primarySoft } : null]}>
      <Text variant="smallMedium" tone="secondary" numberOfLines={1}>
        {label}
      </Text>
      <WeatherIcon weather={weather} size={36} />
      <Text variant="bodySemiBold" tabular>
        {percent}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Scrolls to the screen edge instead of being cut off at the text margin. */
  bleed: { marginHorizontal: -layout.gutter },
  /** Six points outside the text on both sides, so the first label lines up with it. */
  strip: { flexGrow: 1, gap: spacing.xs, paddingHorizontal: layout.gutter - 6 },
  step: { flexGrow: 1, flexBasis: 0, minWidth: 56, maxWidth: 96, alignItems: 'center', gap: 6, paddingTop: 10, paddingBottom: spacing.sm, borderRadius: radius.lg },
  gap: { minWidth: 52, justifyContent: 'center' },
});
