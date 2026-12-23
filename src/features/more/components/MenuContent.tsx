import type { Href } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, ListRow, RowGroup } from '@/components/ui';
import { APP_VERSION } from '@/features/info/appVersion';
import { useProfileStore, useSettingsStore } from '@/stores';
import { spacing } from '@/theme';
import { getMenuGroups } from '../menuGroups';

/** The profile and links to every place that is not a tab. */
export function MenuContent({ onOpen }: { onOpen: (href: Href) => void }) {
  const profile = useProfileStore((s) => s.profile);
  const attendanceTarget = useSettingsStore((s) => s.attendanceTarget);
  const passingMarks = useSettingsStore((s) => s.passingMarks);
  const details = profile ? [profile.enrollmentNumber, `Semester ${profile.currentSemester}`].filter(Boolean).join(', ') : 'Add your name and college';

  return (
    <View style={styles.groups}>
      <RowGroup>
        <ListRow leading={<Avatar name={profile?.name} uri={profile?.avatarUri} size={48} />} title={profile?.name || 'Your profile'} subtitle={details} onPress={() => onOpen('/profile')} />
      </RowGroup>
      {getMenuGroups({ attendanceTarget, passingMarks, version: APP_VERSION }).map((items) => (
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
