import { create } from 'zustand';
import { getDayOfWeek, toDateString } from '@/lib/schedule';
import { useSettingsStore } from '@/stores';
import { getWeekDates } from '@/features/timetable/weekDates';

interface TimetableDateState {
  date: string;
  /** The choice only counts on the day it was made, so tomorrow starts on tomorrow. */
  chosenOn: string;
  selectDate: (date: string) => void;
}

const today = () => toDateString(new Date());

/** The day the timetable shows. Kept while the app is open, so it is still there when the student comes back. */
export const useTimetableDate = create<TimetableDateState>((set) => ({
  date: '',
  chosenOn: '',
  selectDate: (date) => set({ date, chosenOn: today() }),
}));

/** Turns the timetable to a class that was just saved: its own date, or its weekday in the week on show. */
export function showInTimetable({ date, dayOfWeek }: { date?: string; dayOfWeek: number }): void {
  const { date: shown, chosenOn, selectDate } = useTimetableDate.getState();
  const week = getWeekDates(chosenOn === today() ? shown : today(), useSettingsStore.getState().weekStartsOn);
  selectDate(date ?? week.find((day) => getDayOfWeek(day) === dayOfWeek) ?? shown);
}
