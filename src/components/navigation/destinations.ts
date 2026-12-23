import type { Href } from 'expo-router';
import type { IconName } from '@/components/ui/Icon';

export interface Destination {
  label: string;
  href: Extract<Href, string>;
  icon: IconName;
  activeIcon: IconName;
}

export const homeTab: Destination = { label: 'Home', href: '/', icon: 'home-outline', activeIcon: 'home' };
export const timetableTab: Destination = { label: 'Timetable', href: '/schedule', icon: 'calendar-outline', activeIcon: 'calendar' };
export const attendanceTab: Destination = { label: 'Attendance', href: '/attendance', icon: 'checkmark-circle-outline', activeIcon: 'checkmark-circle' };
export const gradesTab: Destination = { label: 'Grades', href: '/gpa', icon: 'bar-chart-outline', activeIcon: 'bar-chart' };
/** Opens over the current tab, so it is never the active one. */
export const askAction: Destination = { label: 'Ask', href: '/campus-ai', icon: 'chatbubble-ellipses-outline', activeIcon: 'chatbubble-ellipses' };

/** Reached from the menu on phones and always visible in the side navigation. */
export const secondaryDestinations: readonly Destination[] = [
  { label: 'Subjects', href: '/academics/subjects', icon: 'book-outline', activeIcon: 'book' },
  { label: 'Classes', href: '/academics/classes', icon: 'albums-outline', activeIcon: 'albums' },
  { label: 'Assignments', href: '/assignments', icon: 'document-text-outline', activeIcon: 'document-text' },
  { label: 'Exams', href: '/exams', icon: 'ribbon-outline', activeIcon: 'ribbon' },
  { label: 'Analytics', href: '/analytics', icon: 'trending-up-outline', activeIcon: 'trending-up' },
];
