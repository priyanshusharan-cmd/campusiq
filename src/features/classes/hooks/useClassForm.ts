import { useState } from 'react';
import { showToast } from '@/components/ui';
import { useLeaveForm } from '@/features/create/hooks/useLeaveForm';
import type { RouteParams } from '@/features/create/routeParams';
import { showInTimetable } from '@/features/timetable/timetableDate';
import { toDateString } from '@/lib/schedule';
import { useActiveSubjects, useAttendanceStore, useCurrentMinute, useProfileStore, useSubjectStore, useTimetableStore } from '@/stores';
import type { ID, Subject, TimetableEntry } from '@/types';
import { describeAdded, isOutsideCollegeHours, suggestDetails, toEntryData, validateClass, type ClassDraft, type ClassErrors } from '../classForm';
import { readEditId, readNewClass, toClassDraft, type ClassRoute } from '../classRoute';
import { moveStart } from '../classTime';
import { deleteClass } from '../deleteClass';
import { useCollegeHours } from './useCollegeHours';

interface ClassForm {
  mode: 'create' | 'edit' | 'missing';
  draft: ClassDraft;
  errors: ClassErrors;
  outsideCollegeHours: boolean;
  subject: Subject | undefined;
  subjects: Subject[];
  change: (changes: Partial<ClassDraft>) => void;
  changeSubject: (id: ID) => void;
  changeStart: (time: string) => void;
  save: () => void;
  remove: () => void;
}

/** Adds or updates a class, and returns how to take that back. */
function storeClass(data: Omit<TimetableEntry, 'id'>, editing: TimetableEntry | undefined): () => void {
  const { addEntry, updateEntry, removeEntry, loadEntries } = useTimetableStore.getState();
  if (!editing) {
    const { id } = addEntry(data);
    return () => removeEntry(id);
  }
  updateEntry(editing.id, data);
  return () => loadEntries(useTimetableStore.getState().entries.map((entry) => (entry.id === editing.id ? editing : entry)));
}

/** Saves the class and its teacher, turns the timetable to it, and offers Undo. */
function saveClass(draft: ClassDraft, subject: Subject, editing: TimetableEntry | undefined): void {
  const { updateSubject } = useSubjectStore.getState();
  const data = toEntryData(draft, subject.color);
  const restoreClass = storeClass(data, editing);
  updateSubject(subject.id, { faculty: draft.faculty.trim() });
  showInTimetable(data);
  showToast(editing ? 'Class saved' : describeAdded(data), {
    label: 'Undo',
    onPress: () => {
      restoreClass();
      updateSubject(subject.id, { faculty: subject.faculty });
    },
  });
}

/** State and actions of the class form, for new and saved classes. */
export function useClassForm(params: RouteParams, route: ClassRoute): ClassForm {
  const subjects = useActiveSubjects();
  const entries = useTimetableStore((s) => s.entries);
  const events = useTimetableStore((s) => s.events);
  const records = useAttendanceStore((s) => s.records);
  const semester = useProfileStore((s) => s.profile);
  const collegeHours = useCollegeHours();
  const today = toDateString(useCurrentMinute());
  const findSubject = (id: ID) => subjects.find((subject) => subject.id === id);

  const editId = readEditId(params);
  // Kept from when the form opened, so deleting the class does not change the form while it closes.
  const [editing] = useState(() => entries.find((entry) => entry.id === editId));
  const [initial] = useState(() => (editing ? toClassDraft(editing, findSubject(editing.subjectId)) : readNewClass(params, route, { subjects, entries, today })));
  const [draft, setDraft] = useState(initial);
  const [showErrors, setShowErrors] = useState(false);

  const { leave, isLeaving } = useLeaveForm(initial, draft);
  const errors = validateClass(draft, {
    entries: entries.filter((entry) => findSubject(entry.subjectId)),
    records,
    events,
    semester,
    collegeHours,
    today,
    editing,
    getSubjectName: (id) => findSubject(id)?.name ?? 'another class',
  });

  const change = (changes: Partial<ClassDraft>) => setDraft((current) => ({ ...current, ...changes }));

  const save = () => {
    const subject = findSubject(draft.subjectId);
    if (isLeaving) return;
    if (!subject || Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    saveClass(draft, subject, editing);
    leave();
  };

  return {
    mode: editing ? 'edit' : editId ? 'missing' : 'create',
    draft,
    errors: showErrors ? errors : {},
    outsideCollegeHours: showErrors && isOutsideCollegeHours(draft, collegeHours),
    subject: findSubject(draft.subjectId),
    subjects,
    change,
    changeSubject: (id) => change({ subjectId: id, faculty: findSubject(id)?.faculty ?? '', color: '', ...suggestDetails(draft, id, entries) }),
    changeStart: (time) => change(moveStart(draft, time)),
    save,
    remove: () => {
      if (!editing) return;
      deleteClass(editing.id);
      leave();
    },
  };
}
