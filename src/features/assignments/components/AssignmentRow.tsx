import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text } from '@/components/ui';
import { MIN_TOUCH, spacing, useTheme } from '@/theme';
import { describeAssignment, type AssignmentItem } from '../assignmentList';

interface AssignmentRowProps extends AssignmentItem {
  now: Date;
  onToggle: () => void;
  onOpen: () => void;
}

/** One assignment: tick it off on the left, open it with the rest of the row. */
export function AssignmentRow({ assignment, subject, now, onToggle, onOpen }: AssignmentRowProps) {
  const { colors } = useTheme();
  const { title } = assignment;
  const isDone = assignment.status === 'completed';
  const note = describeAssignment({ assignment, subject }, now);

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isDone }}
        accessibilityLabel={`${title}, done`}
        onPress={onToggle}
        style={({ pressed }) => [styles.check, pressed ? styles.pressed : null]}
      >
        <Icon name={isDone ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={isDone ? colors.primary : colors.textTertiary} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${note.text}`}
        accessibilityHint="Opens it to read or change"
        onPress={onOpen}
        style={({ pressed }) => [styles.main, pressed ? styles.pressed : null]}
      >
        <View style={styles.text}>
          <Text variant="bodySemiBold" tone={isDone ? 'secondary' : 'primary'} style={isDone ? styles.done : null}>
            {title}
          </Text>
          <Text variant={note.isUrgent ? 'smallSemiBold' : 'small'} tone={note.isUrgent ? 'danger' : 'secondary'} numberOfLines={1}>
            {note.text}
          </Text>
        </View>
        <Icon name="chevron-forward" size={18} color={colors.textTertiary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  check: { width: MIN_TOUCH + spacing.lg, paddingLeft: spacing.sm, alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 62, paddingVertical: spacing.sm, paddingRight: spacing.lg },
  text: { flex: 1, minWidth: 0 },
  done: { textDecorationLine: 'line-through' },
  pressed: { opacity: 0.6 },
});
