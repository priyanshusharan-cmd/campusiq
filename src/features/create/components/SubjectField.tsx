import { useRouter } from 'expo-router';
import React from 'react';
import { Select } from '@/components/form';
import { SubjectTile } from '@/components/subject';
import type { Subject } from '@/types';

interface SubjectFieldProps {
  subjects: readonly Subject[];
  value: string;
  onChange: (subjectId: string) => void;
  error?: string;
}

/** Picks one of this semester's subjects. */
export function SubjectField({ subjects, value, onChange, error }: SubjectFieldProps) {
  const router = useRouter();
  return (
    <Select
      label="Subject"
      required
      placeholder="Choose a subject"
      value={value}
      error={error}
      onChange={onChange}
      options={subjects.map(({ id, name, code, color, icon }) => ({
        value: id,
        label: name,
        description: code || undefined,
        leading: <SubjectTile name={name} code={code} color={color} icon={icon} size={32} />,
      }))}
      empty={{
        title: 'No subjects to choose from',
        message: 'Add the subject first, then come back here.',
        action: { label: 'Add a subject', onPress: () => router.push('/create-subject') },
      }}
    />
  );
}
