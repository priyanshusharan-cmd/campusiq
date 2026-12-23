import { useState } from 'react';
import { showToast } from '@/components/ui';
import { useLeaveForm } from '@/hooks/useLeaveForm';
import type { RouteParams } from '@/lib/routeParams';
import { showInTimetable } from '@/stores/timetableDate';
import { toDateString } from '@/lib/schedule';
import { useActiveSubjects, useAttendanceStore, useCurrentMinute, useProfileStore, useSubjectStore, useTimetableStore } from '@/stores';
import { generateId, type ID, type Subject, type TimetableEntry } from '@/types';
import { changesPastWeeks, planClassChange } from '../classChange';
import { describeAdded, findWeeklyClash, isOutsideCollegeHours, suggestDetails, toEntryData, validateClass, type ClassDraft, type ClassErrors } from '../classForm';
import { readEditId, readNewClass, toClassDraft, type ClassRoute } from '../classRoute';
import { moveStart } from '@/lib/classTime';
import { deleteClass } from '../deleteClass';
import { useCollegeHours } from '@/hooks/useCollegeHours';

interface ClassForm {
  mode: 'create' | 'edit' | 'missing';
  draft: ClassDraft;
  errors: ClassErrors;
  outsideCollegeHours: boolean;
  /** Whether the student has to say from when the class counts. */
  asksCountsFrom: boolean;
  subject: Subject | undefined;
  subjects: Subject[];
  change: (changes: Partial<ClassDraft>) => void;
  changeSubject: (id: ID) => void;
  changeStart: (time: string) => void;
  save: () => void;
  /** Saves and keeps the form open for the next class. */
  saveAndAddAnother: () => void;
  /** Calls off the weekly class that takes place at the same time as this extra class. */
  cancelClash?: { name: string; onPress: () => void };
  remove: () => void;
}

/** Puts `next` in the place of `previous`, and returns how to take that back. */
function replaceEntries(previous: readonly TimetableEntry[], next: readonly TimetableEntry[]): () => void {
  const swap = (out: readonly TimetableEntry[], into: readonly TimetableEntry[]) => {
    const { entries, loadEntries } = useTimetableStore.getState();
    const outIds = new Set(out.map(({ id }) => id));
    loadEntries([...entries.filter(({ id }) => !outIds.has(id)), ...into]);
  };
  swap(previous, next);
  return () => swap(next, previous);
}

interface SavedClass {
  /** Such as "Added on Mondays". */
  text: string;
  undo: () => void;
}

/** Saves the class and its teacher, and turns the timetable to it. */
function saveClass(draft: ClassDraft, subject: Subject, editing: TimetableEntry | undefined): SavedClass {
  const { updateSubject } = useSubjectStore.getState();
  const data = toEntryData(draft, subject.color);
  const next = planClassChange({ data, countsFrom: draft.countsFrom, editing, now: new Date(), createId: generateId });
  const restoreClass = replaceEntries(editing ? [editing] : [], next);
  updateSubject(subject.id, { faculty: draft.faculty.trim() });
  showInTimetable(data);
  return {
    text: describeAdded(data),
    undo: () => {
      restoreClass();
      updateSubject(subject.id, { faculty: subject.faculty });
    },
  };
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
  // A student who already marks attendance adds a class because the timetable changed, not to describe the past.
  const hasMarks = records.some((record) => findSubject(record.subjectId) !== undefined) || entries.some((entry) => entry.startsOn !== undefined);
  const [initial, setInitial] = useState<ClassDraft>(() => (editing ? toClassDraft(editing, findSubject(editing.subjectId)) : readNewClass(params, route, { subjects, entries, today, hasMarks })));
  const [draft, setDraft] = useState(initial);
  const [showErrors, setShowErrors] = useState(false);

  const { leave, isLeaving } = useLeaveForm(initial, draft);
  const context = {
    entries: entries.filter((entry) => findSubject(entry.subjectId)),
    records,
    events,
    semester,
    collegeHours,
    today,
    editing,
    getSubjectName: (id: ID) => findSubject(id)?.name ?? 'another class',
  };
  const errors = validateClass(draft, context);
  const clash = errors.overlap ? findWeeklyClash(draft, context) : undefined;

  const change = (changes: Partial<ClassDraft>) => setDraft((current) => ({ ...current, ...changes }));

  /** Saves a valid form. Otherwise shows what is wrong. */
  const trySave = (): SavedClass | null => {
    const subject = findSubject(draft.subjectId);
    if (isLeaving) return null;
    if (!subject || Object.keys(errors).length > 0) {
      setShowErrors(true);
      return null;
    }
    return saveClass(draft, subject, editing);
  };

  return {
    mode: editing ? 'edit' : editId ? 'missing' : 'create',
    draft,
    errors: showErrors ? errors : {},
    asksCountsFrom: draft.repeat === 'weekly' && changesPastWeeks(draft.day, editing, semester, today),
    outsideCollegeHours: showErrors && isOutsideCollegeHours(draft, collegeHours),
    subject: findSubject(draft.subjectId),
    subjects,
    change,
    changeSubject: (id) => change({ subjectId: id, faculty: findSubject(id)?.faculty ?? '', color: '', ...suggestDetails(draft, id, entries) }),
    changeStart: (time) => change(moveStart(draft, time)),
    save: () => {
      if (trySave()) leave();
    },
    saveAndAddAnother: () => {
      const saved = trySave();
      if (!saved) return;
      // The form stays open, so nothing else says that the class was saved.
      showToast(saved.text, { label: 'Undo', onPress: saved.undo });
      // The same subject and room, ready for its next day and time.
      const next = { ...draft, day: undefined, startTime: '', endTime: '' };
      setInitial(next);
      setDraft(next);
      setShowErrors(false);
    },
    cancelClash:
      showErrors && clash
        ? { name: findSubject(clash.subjectId)?.name ?? 'that class', onPress: () => useAttendanceStore.getState().markAttendance(clash.subjectId, draft.date, 'cancelled', clash.id) }
        : undefined,
    remove: () => {
      if (!editing) return;
      deleteClass(editing.id);
      leave();
    },
  };
}
