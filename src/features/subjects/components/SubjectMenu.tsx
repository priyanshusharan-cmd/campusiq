import { useRouter } from 'expo-router';
import React from 'react';
import { ActionMenu, type MenuAction } from '@/components/ui';
import { getTodayString } from '@/lib/dateUtils';
import type { Subject } from '@/types';
import { deleteSubject } from '../deleteSubject';

interface SubjectMenuProps {
  subject: Subject;
  visible: boolean;
  onClose: () => void;
}

/** Everything that can be done with a subject. */
export function SubjectMenu({ subject, visible, onClose }: SubjectMenuProps) {
  const router = useRouter();
  const { id: subjectId, name, type } = subject;

  const labAction: MenuAction = { label: 'Add a lab class', description: 'A lab that repeats every week', icon: 'flask-outline', onPress: () => router.push({ pathname: '/create-class', params: { subjectId, isLab: 'true' } }) };
  const actions: MenuAction[] = [
    { label: 'Add a weekly class', description: 'Repeats every week', icon: 'calendar-outline', onPress: () => router.push({ pathname: '/create-class', params: { subjectId } }) },
    ...(type === 'theory' ? [] : [labAction]),
    { label: 'Add an extra class', description: 'Happens on one date only', icon: 'add-circle-outline', onPress: () => router.push({ pathname: '/create-extra-class', params: { subjectId, date: getTodayString() } }) },
    { label: 'Edit subject', icon: 'create-outline', onPress: () => router.push({ pathname: '/create-subject', params: { id: subjectId } }) },
    { label: 'Delete subject', icon: 'trash-outline', destructive: true, onPress: () => deleteSubject(subject) },
  ];
  return <ActionMenu visible={visible} onClose={onClose} title={name} actions={actions} />;
}
