import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { SubjectTile } from '@/components/subject';
import { ListRow, RowGroup } from '@/components/ui';
import { describeSubject } from '@/features/subjects/subjectData';
import type { Subject, SubjectAttendance } from '@/types';
import { SubjectTargetSheet } from './SubjectTargetSheet';

/** The subject's facts, target and marks, each leading to where it can be changed. */
export function SubjectDetails({ subject, attendance }: { subject: Subject; attendance: SubjectAttendance }) {
  const router = useRouter();
  const [editingTarget, setEditingTarget] = useState(false);
  const { id, name, code, color, icon, faculty, room, description, attendanceTarget } = subject;

  return (
    <>
      <RowGroup>
        <ListRow
          icon="flag-outline"
          title="Attendance target"
          subtitle={attendanceTarget === undefined ? 'Same as your overall target' : 'Only for this subject'}
          value={`${attendance.target}%`}
          onPress={() => setEditingTarget(true)}
        />
        <ListRow icon="school-outline" title="Marks and grade" onPress={() => router.push({ pathname: '/subject-detail', params: { id } })} />
        <ListRow
          leading={<SubjectTile name={name} code={code} color={color} icon={icon} size={36} />}
          title={describeSubject(subject)}
          subtitle={[faculty, room, description].filter(Boolean).join(', ')}
          accessibilityHint="Edits this subject"
          onPress={() => router.push({ pathname: '/create-subject', params: { id } })}
        />
      </RowGroup>
      <SubjectTargetSheet subject={subject} attendance={attendance} visible={editingTarget} onClose={() => setEditingTarget(false)} />
    </>
  );
}
