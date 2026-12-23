import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DateTimeField } from '@/components/form';
import { showToast, Text } from '@/components/ui';
import { FormScreen } from '@/features/create/components/FormScreen';
import { useLeaveForm } from '@/features/create/hooks/useLeaveForm';
import { useSettingsStore } from '@/stores';
import { spacing } from '@/theme';
import type { TimeSlot } from '@/types';
import { runsPastMidnight, validateCollegeTimings, type TimingErrors } from './collegeTimings';

export function CollegeTimingsScreen() {
  const [initial] = useState<TimeSlot>(() => {
    const { collegeStartTime: startTime, collegeEndTime: endTime } = useSettingsStore.getState();
    return { startTime, endTime };
  });
  const setCollegeTimings = useSettingsStore((s) => s.setCollegeTimings);
  const [timings, setTimings] = useState(initial);
  const [errors, setErrors] = useState<TimingErrors>({});
  const { leave } = useLeaveForm(initial, timings);

  const change = (changes: Partial<TimeSlot>) => {
    setTimings((current) => ({ ...current, ...changes }));
    setErrors({});
  };
  const save = () => {
    const found = validateCollegeTimings(timings);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setCollegeTimings(timings.startTime, timings.endTime);
    showToast('College timings saved');
    leave();
  };

  return (
    <FormScreen title="College timings" submitLabel="Save" onSubmit={save} problem={Object.values(errors)[0]}>
      <View style={styles.times}>
        <View style={styles.time}>
          <DateTimeField mode="time" label="Day starts" value={timings.startTime} onChange={(startTime) => change({ startTime })} error={errors.startTime} />
        </View>
        <View style={styles.time}>
          <DateTimeField mode="time" label="Day ends" value={timings.endTime} onChange={(endTime) => change({ endTime })} error={errors.endTime} />
        </View>
      </View>
      <Text tone="secondary">{runsPastMidnight(timings) ? 'This day ends the next morning, as in evening colleges.' : 'Your timetable shows these hours. New classes must fit inside them.'}</Text>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  times: { flexDirection: 'row', gap: spacing.md },
  time: { flex: 1, minWidth: 0 },
});
