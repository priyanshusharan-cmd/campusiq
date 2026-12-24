import React from 'react';
import { DateTimeField, TextInput } from '@/components/form';
import type { ProfileFieldProps } from '../profileForm';

export function NameField({ values, onChange }: ProfileFieldProps) {
  return (
    <TextInput
      label="Full Name"
      placeholder="Enter your full name"
      value={values.name}
      onChangeText={(name) => onChange({ name })}
      textContentType="name"
      autoComplete="name"
      autoCapitalize="words"
    />
  );
}

/** Nothing here is needed to count attendance or grades. */
export function DetailFields({ values, errors, onChange }: ProfileFieldProps) {
  return (
    <>
      <TextInput label="College" placeholder="Enter your college name" value={values.college} onChangeText={(college) => onChange({ college })} autoCapitalize="words" />
      <TextInput
        label="Branch"
        placeholder="Enter your branch"
        hint="Used to find ready-made subject lists."
        value={values.branch}
        onChangeText={(branch) => onChange({ branch })}
        autoCapitalize="words"
      />
      <TextInput label="Section" placeholder="Enter your section" value={values.section} onChangeText={(section) => onChange({ section })} autoCapitalize="characters" autoCorrect={false} />
      <TextInput label="Roll Number" placeholder="Enter your roll number" value={values.enrollmentNumber} onChangeText={(enrollmentNumber) => onChange({ enrollmentNumber })} autoCapitalize="characters" autoCorrect={false} />
      <TextInput
        label="Email" placeholder="Enter your email address"
        value={values.email}
        onChangeText={(email) => onChange({ email })}
        error={errors.email}
        inputMode="email"
        textContentType="emailAddress"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <DateTimeField mode="date" label="Date of Birth" value={values.dob} onChange={(dob) => onChange({ dob })} error={errors.dob} />
    </>
  );
}
