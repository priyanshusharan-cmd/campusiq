import type { Href } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, ListRow, RowGroup } from '@/components/ui';
import { APP_VERSION } from '@/features/info/appVersion';
import { useLayout } from '@/hooks/useLayout';
import { useProfileStore, useSettingsStore } from '@/stores';
import { spacing } from '@/theme';
import { getSettingsGroups, semesterGroup } from '../menuGroups';

/** Every place without a tab. The desktop layout already shows the profile and the semester's places beside it. */
export function MenuContent({ onOpen }: { onOpen: (href: Href) => void }) {
  const { isWide } = useLayout();
  const profile = useProfileStore((s) => s.profile);
  const attendanceTarget = useSettingsStore((s) => s.attendanceTarget);
  const passingMarks = useSettingsStore((s) => s.passingMarks);
  const details = profile ? [profile.enrollmentNumber, `Semester ${profile.currentSemester}`].filter(Boolean).join(', ') : 'Add your name and college';

  const settingsGroups = getSettingsGroups({ attendanceTarget, passingMarks, version: APP_VERSION });
  const groups = isWide ? settingsGroups : [semesterGroup, ...settingsGroups];

  return (
    <View style={styles.groups}>
      {isWide ? null : (
        <RowGroup>
          <ListRow leading={<Avatar name={profile?.name} uri={profile?.avatarUri} size={48} />} title={profile?.name || 'Your profile'} subtitle={details} onPress={() => onOpen('/profile')} />
        </RowGroup>
      )}
      {groups.map((items) => (
        <RowGroup key={items[0].title}>
          {items.map(({ title, icon, value, href }) => (
            <ListRow key={title} title={title} icon={icon} value={value} onPress={() => onOpen(href)} />
          ))}
        </RowGroup>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  groups: { gap: spacing.lg },
});
