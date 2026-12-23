import type { Href } from 'expo-router';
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

/** Every place that is not a tab, in groups of related things: this semester, how the college works, the app itself. */
export function getMenuGroups({ attendanceTarget, passingMarks, version }: MenuValues): readonly (readonly MenuItem[])[] {
  return [
    [
      { title: 'Ask', icon: 'chatbubble-ellipses-outline', href: '/campus-ai' },
      { title: 'Subjects', icon: 'book-outline', href: '/academics/subjects' },
      { title: 'Classes', icon: 'albums-outline', href: '/academics/classes' },
      { title: 'Assignments', icon: 'document-text-outline', href: '/assignments' },
      { title: 'Exams', icon: 'ribbon-outline', href: '/exams' },
      { title: 'Analytics', icon: 'bar-chart-outline', href: '/analytics' },
    ],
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
