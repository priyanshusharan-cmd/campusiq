import { describeSavedData } from '@/features/subjects/savedSubjectData';
import { countOf } from '@/features/subjects/subjectData';
import { useSubjectStore, useTimetableStore } from '@/stores';
import { confirmAction } from '@/utils/confirm';
import type { ImportedClass, ImportedSubject } from './transferFile';

interface SemesterContent {
  semester: number;
  subjects: readonly ImportedSubject[];
  classes?: readonly ImportedClass[];
}

const getSemesterSubjects = (semester: number) => useSubjectStore.getState().subjects.filter((subject) => subject.semesterId === String(semester));

const describeContent = ({ subjects, classes }: SemesterContent) =>
  [countOf(subjects.length, 'subject'), classes ? countOf(classes.length, 'class', 'classes') : null].filter(Boolean).join(' and ');

/** Shows what is added and everything that goes. Resolves to false when the student says no. */
export function confirmReplacement(content: SemesterContent): Promise<boolean> {
  const { semester } = content;
  const existing = getSemesterSubjects(semester);
  const added = describeContent(content);
  if (existing.length === 0) {
    return confirmAction({ title: `Import into semester ${semester}?`, message: `This adds ${added}.`, confirmLabel: 'Import' });
  }
  const linked = describeSavedData(existing);
  const removed = `${countOf(existing.length, 'subject')}${linked ? `, along with ${linked}` : ''}`;
  return confirmAction({
    title: `Replace semester ${semester}?`,
    message: `This adds ${added}. It first deletes what you have in semester ${semester}: ${removed}. You cannot undo this.`,
    confirmLabel: 'Replace',
    destructive: true,
  });
}

/** Swaps a semester's subjects, and everything that belongs to them, for data that has already been checked. */
export function replaceSemester({ semester, subjects, classes = [] }: SemesterContent): void {
  const { addSubject, removeSubject } = useSubjectStore.getState();
  const { addEntry } = useTimetableStore.getState();
  getSemesterSubjects(semester).forEach((subject) => removeSubject(subject.id));
  const ids = subjects.map((subject) => addSubject({ ...subject, semesterId: String(semester) }).id);
  classes.forEach(({ subjectIndex, ...entry }) => addEntry({ ...entry, subjectId: ids[subjectIndex] }));
}
