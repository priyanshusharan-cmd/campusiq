import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Slider } from '@/components/form';
import { WeatherIcon } from '@/components/sky';
import { Button, Sheet, showToast, Text } from '@/components/ui';
import { calcCanMiss, calcNeedToAttend } from '@/lib/attendanceUtils';
import { describeOutlook, getWeather } from '@/lib/forecast';
import { useSettingsStore, useSubjectStore } from '@/stores';
import { spacing } from '@/theme';
import type { Subject, SubjectAttendance } from '@/types';

interface SubjectTargetSheetProps {
  subject: Subject;
  attendance: SubjectAttendance;
  visible: boolean;
  onClose: () => void;
}

/** Gives one subject its own target, or returns it to the overall one. */
export function SubjectTargetSheet({ subject, attendance, visible, onClose }: SubjectTargetSheetProps) {
  const updateSubject = useSubjectStore((s) => s.updateSubject);
  const overallTarget = useSettingsStore((s) => s.attendanceTarget);
  const [draft, setDraft] = useState<number | null>(null);
  const target = draft ?? attendance.target;
  const { present, totalClasses } = attendance;
  const outlook = { ...attendance, target, canMiss: calcCanMiss(present, totalClasses, target), needToAttend: calcNeedToAttend(present, totalClasses, target) };

  const close = () => {
    setDraft(null);
    onClose();
  };
  const save = (attendanceTarget: number | undefined) => {
    updateSubject(subject.id, { attendanceTarget });
    showToast(attendanceTarget === undefined ? `Using the overall target, ${overallTarget}%` : `Target set to ${attendanceTarget}%`);
    close();
  };

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title="Attendance target"
      message={subject.name}
      footer={
        <>
          <Button label="Save target" block onPress={() => save(target)} />
          {subject.attendanceTarget !== undefined ? <Button label={`Use the overall target, ${overallTarget}%`} variant="quiet" block onPress={() => save(undefined)} /> : null}
        </>
      }
    >
      <Slider label="Target" value={target} onChange={setDraft} min={1} max={100} format={(value) => `${value}%`} />
      <View style={styles.outlook}>
        <WeatherIcon weather={getWeather(outlook)} size={32} />
        <Text tone="secondary" style={styles.text}>
          {describeOutlook(outlook)}
        </Text>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  outlook: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  text: { flex: 1 },
});
