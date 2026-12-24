import type { Href } from 'expo-router';
import { secondaryDestinations } from '@/components/navigation/destinations';
import type { IconName } from '@/components/ui';

interface MenuItem {
  title: string;
  icon: IconName;
  href: Href;
  value?: string;
}

interface MenuValues {
  attendanceTarget: number;
  version: string;
}

/** The places a laptop shows in its side navigation. Phones reach them from the menu. */
export const semesterGroup: readonly MenuItem[] = secondaryDestinations.map(({ label, icon, href }) => ({ title: label, icon, href }));

/** How the college works, then the app itself. */
export function getSettingsGroups({ attendanceTarget, version }: MenuValues): readonly (readonly MenuItem[])[] {
  return [
    [
      { title: 'Attendance Target', icon: 'flag-outline', href: '/academics/attendance-goals', value: `${attendanceTarget}%` },
      { title: 'College Timings', icon: 'time-outline', href: '/college-timings' },
      { title: 'Grading Setup', icon: 'calculator-outline', href: '/grading-setup' },
    ],
    [
      { title: 'Settings', icon: 'settings-outline', href: '/settings' },
      { title: 'About', icon: 'information-circle-outline', href: '/about', value: version },
    ],
  ];
}
