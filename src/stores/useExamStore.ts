import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Exam, ID } from '@/types';
import { zustandStorage } from './storage';

interface ExamState {
  exams: Exam[];
  loadExams: (exams: Exam[]) => void;
  removeExamsBySubject: (subjectId: ID) => void;
}

/**
 * Exams from versions of the app that had a list for them. No screen shows them any more.
 * They stay saved, and in every backup, so that nothing a student wrote is thrown away.
 */
export const useExamStore = create<ExamState>()(
  persist(
    (set) => ({
      exams: [],
      loadExams: (exams) => set({ exams }),
      removeExamsBySubject: (subjectId) => set((state) => ({ exams: state.exams.filter((item) => item.subjectId !== subjectId) })),
    }),
    { name: 'exam-storage', storage: createJSONStorage(() => zustandStorage) },
  ),
);
