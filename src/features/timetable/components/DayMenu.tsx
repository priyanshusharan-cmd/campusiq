import { format, parseISO } from 'date-fns';
import { useRouter } from 'expo-router';
import React from 'react';
import { ActionMenu, type MenuAction } from '@/components/ui';
import { toDateString } from '@/lib/schedule';
import { useCurrentMinute } from '@/stores';
import { confirmAction } from '@/utils/confirm';
import { changeDay } from '../changeDay';
import { describeDay, describeLoss, getDayChanges, summarizeDay, type DayChange, type DaySources } from '../dayMarks';
import { isInSemester } from '../daySchedule';

interface DayMenuProps {
  date: string | null;
  sources: DaySources;
  visible: boolean;
  onClose: () => void;
  /** Shows the day's classes. */
  onOpenDay: (date: string) => void;
}

type ChangeLook = Omit<MenuAction, 'onPress'>;

const LOOKS: Record<DayChange, ChangeLook> = {
  attended: { label: 'I attended every class', icon: 'checkmark-circle-outline' },
  missed: { label: 'I missed every class', icon: 'close-circle-outline' },
  holiday: { label: "It's a holiday", icon: 'sunny-outline' },
  exam: { label: "It's an exam day", icon: 'ribbon-outline' },
  clear: { label: 'Clear this day', icon: 'trash-outline', destructive: true },
};

/** Marks or clears a whole day, and asks first when that would replace existing marks. */
export function DayMenu({ date, sources, visible, onClose, onOpenDay }: DayMenuProps) {
  const router = useRouter();
  const now = useCurrentMinute();
  if (!date) return null;

  const today = toDateString(now);
  const summary = summarizeDay(date, sources);
  const dayName = format(parseISO(date), 'EEEE d MMMM');

  const apply = async (change: DayChange) => {
    const loss = describeLoss(summary, change);
    if (!loss) {
      changeDay(date, change);
      return;
    }
    const isClear = change === 'clear';
    const confirmed = await confirmAction({ title: isClear ? `Clear ${dayName}?` : `Change ${dayName}?`, message: loss, confirmLabel: isClear ? 'Clear day' : 'Replace marks', destructive: true });
    if (confirmed) changeDay(date, change);
  };

  const actions: MenuAction[] = getDayChanges(summary, date, now).map((change) => ({
    ...LOOKS[change],
    ...(change === 'missed' && date > today ? { label: "I'll miss every class" } : null),
    onPress: () => void apply(change),
  }));
  if (!summary.event && summary.classes > 0) {
    actions.unshift({ label: 'See the classes', icon: 'list-outline', onPress: () => onOpenDay(date) });
  } else if (!summary.event && isInSemester(date, sources.semester ?? {})) {
    actions.unshift({ label: 'Add an extra class', icon: 'add-outline', onPress: () => router.push({ pathname: '/create-extra-class', params: { date } }) });
  }

  return <ActionMenu visible={visible} onClose={onClose} title={dayName} message={describeDay(summary, date < today)} actions={actions} />;
}
