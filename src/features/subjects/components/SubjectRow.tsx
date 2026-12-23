import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SubjectTile } from '@/components/subject';
import { IconButton, Text } from '@/components/ui';
import { spacing } from '@/theme';
import type { Subject } from '@/types';
import { describeSubject } from '@/lib/subjectData';

interface SubjectRowProps {
  subject: Subject;
  onPress: () => void;
  onOpenMenu: () => void;
}

/** A subject that opens its page, with a separate button for everything else. */
export function SubjectRow({ subject, onPress, onOpenMenu }: SubjectRowProps) {
  const { name, code, color, icon } = subject;
  const facts = describeSubject(subject);
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${facts}`}
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed ? styles.pressed : null]}
      >
        <SubjectTile name={name} code={code} color={color} icon={icon} />
        <View style={styles.text}>
          <Text variant="bodySemiBold">{name}</Text>
          <Text variant="small" tone="secondary">
            {facts}
          </Text>
        </View>
      </Pressable>
      <IconButton icon="ellipsis-horizontal" label={`More for ${name}`} onPress={onOpenMenu} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing.sm },
  main: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: spacing.md, paddingLeft: spacing.lg },
  pressed: { opacity: 0.6 },
  text: { flex: 1, minWidth: 0, gap: 1 },
});
