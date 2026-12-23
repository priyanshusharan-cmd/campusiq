import type { ID, Subject } from '@/types';

/** The subject to start a form with: the only one there is, or none when the student has to choose. */
export const getOnlySubject = (subjects: readonly Subject[]): ID => (subjects.length === 1 ? subjects[0].id : '');
