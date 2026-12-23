import React from 'react';
import { showToast, Text } from '@/components/ui';
import { FormScreen } from '@/features/create/components/FormScreen';
import { useLeaveForm } from '@/features/create/hooks/useLeaveForm';
import { useProfileStore } from '@/stores';
import { confirmAction } from '@/utils/confirm';
import { DetailFields, NameField } from './components/DetailFields';
import { SemesterDateFields } from './components/SemesterDateFields';
import { SemesterPicker } from './components/SemesterPicker';
import { useProfileForm } from './hooks/useProfileForm';
import { saveProfile } from './semesters';

export function EditProfileScreen() {
  const savedSemester = useProfileStore((s) => s.profile?.currentSemester);
  const { initial, values, errors, change, check } = useProfileForm();
  const { leave, isLeaving } = useLeaveForm(initial, values);
  const fields = { values, errors, onChange: change };
  const switchesSemester = savedSemester !== undefined && savedSemester !== values.currentSemester;

  const save = async () => {
    if (isLeaving || !check()) return;
    const confirmed =
      !switchesSemester ||
      (await confirmAction({
        title: `Switch to semester ${values.currentSemester}?`,
        message: `Home, Timetable and Attendance will show semester ${values.currentSemester}. Everything from semester ${savedSemester} stays saved, and you can switch back at any time.`,
        confirmLabel: 'Switch semester',
      }));
    if (!confirmed) return;
    saveProfile(values);
    showToast(switchesSemester ? `Now in semester ${values.currentSemester}` : 'Profile saved');
    leave();
  };

  return (
    <FormScreen title="Edit profile" submitLabel="Save" onSubmit={() => void save()} problem={Object.values(errors)[0]}>
      <NameField {...fields} />
      <SemesterPicker value={values.currentSemester} onChange={(currentSemester) => change({ currentSemester })} error={errors.currentSemester} />
      <SemesterDateFields {...fields} />
      <Text variant="small" tone="secondary">
        {switchesSemester ? `Check these dates for semester ${values.currentSemester}. Attendance is counted between them.` : 'Attendance is counted between these dates.'}
      </Text>
      <DetailFields {...fields} />
    </FormScreen>
  );
}
