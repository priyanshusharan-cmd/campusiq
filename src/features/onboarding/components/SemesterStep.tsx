import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Disclosure, Text } from '@/components/ui';
import { DetailFields, NameField } from '@/features/profile/components/DetailFields';
import { SemesterDateFields } from '@/features/profile/components/SemesterDateFields';
import { SemesterPicker } from '@/features/profile/components/SemesterPicker';
import type { ProfileFieldProps } from '@/features/profile/profileForm';
import { STORAGE_PLACE } from '@/features/settings/storagePlace';
import { spacing } from '@/theme';
import { SegmentedControl } from '@/components/form';
import { useProfileStore, useSettingsStore } from '@/stores';
import { OnboardingFrame } from './OnboardingFrame';
import { RestoreLink } from './RestoreLink';
import { RestoreOffer } from './RestoreOffer';
import { SampleDataLink } from './SampleDataLink';

const TARGETS = ['75', '80', '85', '90'].map((value) => ({ value, label: `${value}%` }));

interface SemesterStepProps extends ProfileFieldProps {
  onContinue: () => void;
}

/** Asks only for what attendance needs. The dates are filled in with the usual ones. */
export function SemesterStep({ onContinue, ...fields }: SemesterStepProps) {
  const { values, errors, onChange } = fields;
  const attendanceTarget = useSettingsStore((s) => s.attendanceTarget);
  const setAttendanceTarget = useSettingsStore((s) => s.setAttendanceTarget);
  // Asked on the first visit only, not to someone who comes back to correct a date.
  const isNew = useProfileStore((s) => s.profile === null);
  return (
    <OnboardingFrame
      progress="Step 1 of 2"
      title="Welcome to CampusIQ"
      detail="Know which classes you can skip"
      footer={
        <>
          <Button label="Continue" size="lg" block onPress={onContinue} />
          <View style={styles.links}>
            {isNew ? <RestoreLink /> : null}
            <SampleDataLink />
          </View>
          <Text variant="small" tone="secondary" align="center">
            {`Everything is saved only ${STORAGE_PLACE}.`}
          </Text>
        </>
      }
    >
      <View style={styles.fields}>
        {isNew ? <RestoreOffer /> : null}
        <SemesterPicker value={values.currentSemester} onChange={(currentSemester) => onChange({ currentSemester })} error={errors.currentSemester} />
        <View style={styles.dates}>
          <SemesterDateFields {...fields} />
          <Text variant="small" tone="secondary">
            These are the usual dates. Change them if your college's are different.
          </Text>
        </View>
        <SegmentedControl label="Attendance your college needs" options={TARGETS} value={String(attendanceTarget)} onChange={(target) => setAttendanceTarget(Number(target))} hint="You can set any number later, also for one subject." />
        <NameField {...fields} />
      </View>
      <View style={styles.more}>
        <Disclosure title="Add college, branch and more">
          <View style={styles.fields}>
            <DetailFields {...fields} />
          </View>
        </Disclosure>
      </View>
    </OnboardingFrame>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.xl },
  dates: { gap: 6 },
  links: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  /** The disclosure brings its own side padding. */
  more: { marginHorizontal: -spacing.lg, marginTop: spacing.md },
});
