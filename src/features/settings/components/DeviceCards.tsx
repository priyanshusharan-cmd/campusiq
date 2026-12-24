import React from 'react';
import { SwitchRow } from '@/components/form';
import { RowGroup } from '@/components/ui';
import { useSettingsStore } from '@/stores';
import { triggerHaptic } from '@/utils/haptics';
import { useAppLock } from '../hooks/useAppLock';
import { useReminderSettings } from '../hooks/useReminderSettings';
import { ChoiceRow } from './ChoiceRow';

const MINUTE_OPTIONS = ['5', '10', '15', '30'].map((value) => ({ value, label: `${value} minutes before` }));

/** Settings that need the phone itself: notifications, vibration and its screen lock. */
export function DeviceCards() {
  const reminders = useReminderSettings();
  const appLock = useAppLock();
  const haptics = useSettingsStore((s) => s.hapticFeedback);
  const toggleHaptics = useSettingsStore((s) => s.toggleHapticFeedback);

  return (
    <>
      <RowGroup>
          <SwitchRow icon="notifications-outline" title="Class Reminders" value={reminders.classReminders} onChange={reminders.setClassReminders} />
          {reminders.classReminders ? (
            <ChoiceRow
              title="Remind Me"
              icon="time-outline"
              options={MINUTE_OPTIONS}
              value={String(reminders.minutesBefore)}
              onChange={(value) => reminders.setMinutesBefore(Number(value))}
            />
          ) : null}
      </RowGroup>
      <RowGroup>
        <SwitchRow
          icon="phone-portrait-outline"
          title="Vibration"
          value={haptics}
          onChange={() => {
            toggleHaptics();
            // Felt only when it was just turned on.
            triggerHaptic('light');
          }}
        />
        <SwitchRow icon="lock-closed-outline" title="App Lock" subtitle="Face, fingerprint or passcode" value={appLock.enabled} onChange={appLock.setEnabled} />
      </RowGroup>
    </>
  );
}
