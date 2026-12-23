import React from 'react';
import { RowGroup } from '@/components/ui';
import type { WebLayoutMode } from '@/platform/webLayout';
import { useSettingsStore } from '@/stores';
import type { ThemeMode } from '@/theme';
import { useCanChooseLayout } from '../hooks/useCanChooseLayout';
import { AccentRow } from './AccentRow';
import { ChoiceRow } from './ChoiceRow';

const THEMES: readonly { value: ThemeMode; label: string; description?: string }[] = [
  { value: 'system', label: 'Automatic', description: 'Follows this device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const WEEK_STARTS = [
  { value: 'monday', label: 'Monday' },
  { value: 'sunday', label: 'Sunday' },
] as const;

const LAYOUTS: readonly { value: WebLayoutMode; label: string }[] = [
  { value: 'auto', label: 'Desktop layout' },
  { value: 'phone', label: 'Phone view' },
];

export function AppearanceCard() {
  const canChooseLayout = useCanChooseLayout();
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const weekStartsOn = useSettingsStore((s) => s.weekStartsOn);
  const setWeekStartsOn = useSettingsStore((s) => s.setWeekStartsOn);
  const webLayout = useSettingsStore((s) => s.webLayout);
  const setWebLayout = useSettingsStore((s) => s.setWebLayout);

  return (
    <RowGroup>
      <ChoiceRow title="Theme" icon="moon-outline" options={THEMES} value={theme} onChange={setTheme} />
      <AccentRow />
      <ChoiceRow
        title="Week starts on"
        icon="calendar-outline"
        options={WEEK_STARTS}
        value={weekStartsOn === 1 ? 'sunday' : 'monday'}
        // The store counts from Monday.
        onChange={(value) => setWeekStartsOn(value === 'sunday' ? 1 : 0)}
      />
      {canChooseLayout ? <ChoiceRow title="Layout" icon="desktop-outline" options={LAYOUTS} value={webLayout} onChange={setWebLayout} /> : null}
    </RowGroup>
  );
}
