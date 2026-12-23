import { useRouter, type Href } from 'expo-router';
import React from 'react';
import { ListRow, RowGroup, Screen, type IconName } from '@/components/ui';

interface Choice {
  title: string;
  subtitle?: string;
  icon: IconName;
  href: Href;
}

const CHOICES: readonly Choice[] = [
  { title: 'Subjects', icon: 'book-outline', href: '/academics/subjects' },
  { title: 'Classes', icon: 'calendar-outline', href: '/academics/classes' },
  { title: 'Marks', icon: 'school-outline', href: '/gpa?tab=tracker' },
  { title: 'Timetable from a photo', subtitle: 'You check every class before it is saved', icon: 'camera-outline', href: '/timetable-photo' },
];

/** Everything a student can add, in one list. */
export default function CreateHubScreen() {
  const router = useRouter();

  const open = (href: Href) => {
    // The grades tab is already open underneath, so go back to it instead of stacking a second one.
    if (typeof href === 'string' && href.startsWith('/gpa')) router.dismissTo(href);
    // Takes this list's place, so saving returns to where the student came from.
    else router.replace(href);
  };

  return (
    <Screen title="Add something">
      <RowGroup>
        {CHOICES.map(({ href, ...row }) => (
          <ListRow key={row.title} {...row} onPress={() => open(href)} />
        ))}
      </RowGroup>
    </Screen>
  );
}
