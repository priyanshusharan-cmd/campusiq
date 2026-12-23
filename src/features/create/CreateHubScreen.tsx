import { useRouter, type Href } from 'expo-router';
import React from 'react';
import { ListRow, RowGroup, Screen, Section, type IconName } from '@/components/ui';

interface Choice {
  title: string;
  subtitle: string;
  icon: IconName;
  href: Href;
}

const WEEK: readonly Choice[] = [
  { title: 'Class', subtitle: 'A lecture or lab, every week or only once', icon: 'calendar-outline', href: '/create-class' },
  { title: 'Assignment', subtitle: 'Something to hand in', icon: 'document-text-outline', href: '/create-assignment' },
  { title: 'Exam', subtitle: 'A mid semester, quiz or viva', icon: 'ribbon-outline', href: '/create-exam' },
];

const SEMESTER: readonly Choice[] = [
  { title: 'Subject', subtitle: 'Its name, credits and colour', icon: 'book-outline', href: '/create-subject' },
  { title: 'Marks', subtitle: 'The results of a semester', icon: 'school-outline', href: '/gpa?tab=tracker' },
  { title: 'Target SGPA', subtitle: 'What each subject needs to reach it', icon: 'flag-outline', href: '/gpa?tab=goals' },
  { title: 'Attendance target', subtitle: 'The percentage you want to keep', icon: 'partly-sunny-outline', href: '/academics/attendance-goals' },
];

const PHOTO: Choice = { title: 'Read a timetable photo', subtitle: 'You check every class before it is saved', icon: 'camera-outline', href: '/campus-ai' };

/** Everything a student can add, in one list. */
export default function CreateHubScreen() {
  const router = useRouter();

  const open = (href: Href) => {
    // The grades tab is already open underneath, so go back to it instead of stacking a second one.
    if (typeof href === 'string' && href.startsWith('/gpa')) router.dismissTo(href);
    // Takes this list's place, so saving returns to where the student came from.
    else router.replace(href);
  };

  const renderChoice = ({ title, subtitle, icon, href }: Choice) => <ListRow key={title} title={title} subtitle={subtitle} icon={icon} onPress={() => open(href)} />;

  return (
    <Screen title="Add something">
      <Section title="Your week">
        <RowGroup>{WEEK.map(renderChoice)}</RowGroup>
      </Section>
      <Section title="Your semester">
        <RowGroup>{SEMESTER.map(renderChoice)}</RowGroup>
      </Section>
      <Section title="From a photo">
        <RowGroup>{renderChoice(PHOTO)}</RowGroup>
      </Section>
    </Screen>
  );
}
