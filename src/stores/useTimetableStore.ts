// Campora — Timetable Store (Zustand)

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { TimetableEntry, TimetableEntryWithSubject, ID, DayEvent, DayEvents, DayOfWeek, ClassType, Subject } from '@/types';
import { generateId } from '@/types';
import { getClassesOnDate, getWeeklyClasses, toDateString } from '@/lib/schedule';
import { useActiveSubjects } from './useSubjectStore';
import { useCurrentMinute } from './useCurrentMinute';
import { useProfileStore } from './useProfileStore';
import { zustandStorage } from './storage';

interface TimetableState {
  entries: TimetableEntry[];
  addEntry: (data: { subjectId: ID; dayOfWeek: DayOfWeek; date?: string; startTime: string; endTime: string; room?: string; type?: ClassType; color?: string }) => TimetableEntry;
  updateEntry: (id: ID, updates: Partial<TimetableEntry>) => void;
  removeEntry: (id: ID) => void;
  removeEntriesBySubject: (subjectId: ID) => void;
  getEntriesForDay: (day: DayOfWeek) => TimetableEntry[];
  loadEntries: (entries: TimetableEntry[]) => void;
  clearEntries: () => void;
  events: DayEvents;
  setEvent: (dateString: string, type: DayEvent | null) => void;
}

export const useTimetableStore = create<TimetableState>()(
  persist(
    (set, get) => ({
  entries: [],

  addEntry: (data) => {
    const entry: TimetableEntry = {
      id: generateId(),
      subjectId: data.subjectId,
      dayOfWeek: data.dayOfWeek,
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      room: data.room || '',
      type: data.type || 'lecture',
      color: data.color,
    };
    set((state) => ({ entries: [...state.entries, entry] }));
    return entry;
  },

  updateEntry: (id, updates) => {
    set((state) => ({
      entries: state.entries.map((e) => (e.id === id ? { ...e, ...updates } : e)),
    }));
  },

  removeEntry: (id) => {
    set((state) => ({ entries: state.entries.filter((e) => e.id !== id) }));
  },

  removeEntriesBySubject: (subjectId) => {
    set((state) => ({ entries: state.entries.filter((e) => e.subjectId !== subjectId) }));
  },

  getEntriesForDay: (day) => getWeeklyClasses(get().entries, day),

  loadEntries: (entries) => set({ entries }),
  clearEntries: () => set({ entries: [] }),
  events: {},
  setEvent: (dateString, type) => {
    set((state) => {
      const newEvents = { ...state.events };
      if (type === null) {
        delete newEvents[dateString];
      } else {
        newEvents[dateString] = type;
      }
      return { events: newEvents };
    });
  },
}),
{
  name: 'campora-timetable-storage',
  storage: createJSONStorage(() => zustandStorage),
}
)
);

/** Keeps the classes of the given subjects and adds what the UI shows about each subject. */
export function withSubjects(entries: TimetableEntry[], subjects: Subject[]): TimetableEntryWithSubject[] {
  return entries.flatMap((entry) => {
    const subject = subjects.find((s) => s.id === entry.subjectId);
    if (!subject) return [];
    return {
      ...entry,
      subjectName: subject.name,
      subjectShortName: subject.shortName,
      subjectColor: entry.color || subject.color,
      subjectIcon: subject.icon,
      faculty: subject.faculty,
    };
  });
}

/** Classes on a date: weekly and extra ones. Empty on holidays, exam days and outside the semester. */
export function useClassesForDate(date: string): TimetableEntryWithSubject[] {
  const entries = useTimetableStore((s) => s.entries);
  const events = useTimetableStore((s) => s.events);
  const activeSubjects = useActiveSubjects();
  const semester = useProfileStore((s) => s.profile);

  return withSubjects(getClassesOnDate(entries, date, { semester, events }), activeSubjects);
}

export function useTodayClasses(): TimetableEntryWithSubject[] {
  return useClassesForDate(toDateString(useCurrentMinute()));
}

/** The weekly timetable for a weekday. Extra classes belong to a date, so they are not part of it. */
export function useClassesForDay(day: DayOfWeek): TimetableEntryWithSubject[] {
  const entries = useTimetableStore((s) => s.entries);
  const activeSubjects = useActiveSubjects();

  return withSubjects(getWeeklyClasses(entries, day), activeSubjects);
}
