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
  passingMarks: number;
  version: string;
}

/** The places a laptop shows in its side navigation. Phones reach them from the menu. */
export const semesterGroup: readonly MenuItem[] = secondaryDestinations.map(({ label, icon, href }) => ({ title: label, icon, href }));

/** How the college works, then the app itself. */
export function getSettingsGroups({ attendanceTarget, passingMarks, version }: MenuValues): readonly (readonly MenuItem[])[] {
  return [
    [
      { title: 'Attendance target', icon: 'flag-outline', href: '/academics/attendance-goals', value: `${attendanceTarget}%` },
      { title: 'College timings', icon: 'time-outline', href: '/college-timings' },
      { title: 'Grading setup', icon: 'calculator-outline', href: '/grading-setup' },
      { title: 'Pass mark', icon: 'checkmark-circle-outline', href: { pathname: '/grading-setup', params: { section: 'pass' } }, value: String(passingMarks) },
      { title: 'Import subjects', icon: 'download-outline', href: '/import-subjects' },
    ],
    [
      { title: 'Settings', icon: 'settings-outline', href: '/settings' },
      { title: 'Privacy', icon: 'shield-checkmark-outline', href: '/privacy-policy' },
      { title: 'About', icon: 'information-circle-outline', href: '/about', value: version },
    ],
  ];
}
