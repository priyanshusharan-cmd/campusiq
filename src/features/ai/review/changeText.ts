import { formatDateShort, formatTime } from '@/lib/dateUtils';
import type { ActionChange } from '../services/actionDraft';
import { getChangeField, type ReviewField } from './reviewFields';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

export const isTime = (time: string) => TIME.test(time);
export const showDate = (date: string) => (DATE.test(date) ? formatDateShort(date) : 'no date');
export const showTime = (time: string) => (isTime(time) ? formatTime(time) : '?');

/** The choice's own words, or the value as it is. */
export function showValue(field: ReviewField, value: string): string {
  if (value === '') return 'empty';
  if (field.kind === 'choice') return field.choices.find((choice) => choice.value === value)?.label ?? value;
  if (field.kind === 'date') return showDate(value);
  return field.kind === 'time' ? showTime(value) : value;
}

/** "College day starts: 9:00 AM → 8:00 AM" */
export function describeFieldChange(change: ActionChange, current: unknown): string {
  const field = getChangeField(change);
  const previous = String(current ?? '');
  const next = showValue(field, change.value);
  return previous ? `${field.label}: ${showValue(field, previous)} → ${next}` : `${field.label}: ${next}`;
}
