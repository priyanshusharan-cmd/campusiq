import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Assignment, ID } from '@/types';
import { zustandStorage } from './storage';

interface AssignmentState {
  assignments: Assignment[];
  loadAssignments: (assignments: Assignment[]) => void;
  removeAssignmentsBySubject: (subjectId: ID) => void;
}

/**
 * Assignments from versions of the app that had a list for them. No screen shows them any more.
 * They stay saved, and in every backup, so that nothing a student wrote is thrown away.
 */
export const useAssignmentStore = create<AssignmentState>()(
  persist(
    (set) => ({
      assignments: [],
      loadAssignments: (assignments) => set({ assignments }),
      removeAssignmentsBySubject: (subjectId) => set((state) => ({ assignments: state.assignments.filter((item) => item.subjectId !== subjectId) })),
    }),
    { name: 'assignment-storage', storage: createJSONStorage(() => zustandStorage) },
  ),
);
