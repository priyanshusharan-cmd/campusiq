// Campora — Attendance Store (Zustand)

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { useMemo } from 'react';
import type { AttendanceRecord, AttendanceStatus, SubjectAttendance, ID, TimetableEntry } from '@/types';
import { generateId } from '@/types';
import { getClassesOnDate } from '@/lib/schedule';
import { findClassRecord, summarizeOverallAttendance, summarizeSubjectAttendance, type OverallAttendance } from '@/lib/subjectAttendance';
import { getActiveSubjects, useActiveSubjects } from './useSubjectStore';
import { useCurrentMinute } from './useCurrentMinute';
import { useSettingsStore } from './useSettingsStore';
import { useTimetableStore } from './useTimetableStore';
import { useProfileStore } from './useProfileStore';
import { zustandStorage } from './storage';

interface AttendanceState {
  records: AttendanceRecord[];
  markAttendance: (subjectId: ID, date: string, status: AttendanceStatus, timetableEntryId?: ID) => void;
  updateRecord: (id: ID, status: AttendanceStatus) => void;
  removeRecord: (id: ID) => void;
  /** Removes the mark of one class on one date. It then counts as attended once it is over. */
  clearClassMark: (subjectId: ID, date: string, timetableEntryId: ID) => void;
  removeRecordsBySubject: (subjectId: ID) => void;
  removeRecordsByDate: (date: string) => void;
  getRecordsBySubject: (subjectId: ID) => AttendanceRecord[];
  getRecordsByDate: (date: string) => AttendanceRecord[];
  hasRecordForEntry: (date: string, timetableEntryId: ID) => boolean;
  markBulkAttendance: (date: string, status: AttendanceStatus) => void;
  markDayAsHoliday: (date: string) => void;
  markDayAsExam: (date: string) => void;
  loadRecords: (records: AttendanceRecord[]) => void;
  clearRecords: () => void;
}

/** This semester's classes on a date, including those a holiday or exam day replaces. */
function getActiveClassesOnDate(date: string): TimetableEntry[] {
  const activeSubjectIds = new Set(getActiveSubjects().map((subject) => subject.id));
  const { entries } = useTimetableStore.getState();
  const semester = useProfileStore.getState().profile;
  return getClassesOnDate(entries, date, { semester }).filter((entry) => activeSubjectIds.has(entry.subjectId));
}

export const useAttendanceStore = create<AttendanceState>()(
  persist(
    (set, get) => ({
  records: [],

  markAttendance: (subjectId, date, status, timetableEntryId) => {
    const { entries } = useTimetableStore.getState();
    const existing = findClassRecord(subjectId, { dateStr: date, entryId: timetableEntryId }, { entries, records: get().records });

    if (existing) {
      // Update existing record
      set((state) => ({
        records: state.records.map((r) =>
          r.id === existing.id ? { ...r, timetableEntryId, status, markedAt: new Date() } : r
        ),
      }));
    } else {
      // Create new record
      const record: AttendanceRecord = {
        id: generateId(),
        subjectId,
        date,
        status,
        timetableEntryId,
        markedAt: new Date(),
      };
      set((state) => ({ records: [...state.records, record] }));
    }
  },

  updateRecord: (id, status) => {
    set((state) => ({
      records: state.records.map((r) =>
        r.id === id ? { ...r, status, markedAt: new Date() } : r
      ),
    }));
  },

  removeRecord: (id) => {
    set((state) => ({ records: state.records.filter((r) => r.id !== id) }));
  },

  clearClassMark: (subjectId, date, timetableEntryId) => {
    const { entries } = useTimetableStore.getState();
    const record = findClassRecord(subjectId, { dateStr: date, entryId: timetableEntryId }, { entries, records: get().records });
    if (record) get().removeRecord(record.id);
  },

  removeRecordsBySubject: (subjectId) => {
    set((state) => ({ records: state.records.filter((r) => r.subjectId !== subjectId) }));
  },

  removeRecordsByDate: (date) => {
    set((state) => ({ records: state.records.filter((r) => r.date !== date) }));
  },

  getRecordsBySubject: (subjectId) => {
    return get().records.filter((r) => r.subjectId === subjectId);
  },

  getRecordsByDate: (date) => {
    return get().records.filter((r) => r.date === date);
  },

  hasRecordForEntry: (date, timetableEntryId) => {
    return get().records.some((r) => r.date === date && r.timetableEntryId === timetableEntryId);
  },

  markBulkAttendance: (date, status) => {
    getActiveClassesOnDate(date).forEach((entry) => {
      get().markAttendance(entry.subjectId, date, status, entry.id);
    });
  },

  markDayAsHoliday: (date) => {
    useTimetableStore.getState().setEvent(date, 'holiday');
    get().markBulkAttendance(date, 'holiday');
  },

  // Regular classes do not take place on an exam day.
  markDayAsExam: (date) => {
    useTimetableStore.getState().setEvent(date, 'exam');
    get().markBulkAttendance(date, 'cancelled');
  },

  loadRecords: (records) => set({ records }),

  clearRecords: () => set({ records: [] }),
}),
    {
      name: 'attendance-storage',
      storage: createJSONStorage(() => zustandStorage),
    }
  )
);

// Derived hook: get subject-wise attendance summary
export function useSubjectAttendance(): SubjectAttendance[] {
  const records = useAttendanceStore((s) => s.records);
  const subjects = useActiveSubjects();
  const defaultTarget = useSettingsStore((s) => s.attendanceTarget);
  const entries = useTimetableStore((s) => s.entries);
  const events = useTimetableStore((s) => s.events);
  const semester = useProfileStore((s) => s.profile);
  const now = useCurrentMinute();

  return useMemo(
    () => subjects.map((subject) =>
      summarizeSubjectAttendance(subject, defaultTarget, { entries, records, events, semester, now })),
    [subjects, defaultTarget, entries, records, events, semester, now]
  );
}

// Get overall attendance
export function useOverallAttendance(): OverallAttendance {
  const subjects = useSubjectAttendance();
  const target = useSettingsStore((s) => s.attendanceTarget);
  return useMemo(() => summarizeOverallAttendance(subjects, target), [subjects, target]);
}
