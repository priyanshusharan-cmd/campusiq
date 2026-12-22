import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { radius, spacing, useTheme } from '@/theme';
import type { AttendanceStatus } from '@/types';
import { triggerHaptic } from '@/utils/haptics';
import { statusLooks } from './attendanceStatus';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { Text } from './Text';

interface AttendanceStatusSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Which class is being marked. */
  subjectName: string;
  /** Date and time in words, such as "Tue 22 Dec, 11:00 AM". */
  when: string;
  /** Undefined when nothing has been marked yet. */
  current?: AttendanceStatus;
  onSelect: (status: AttendanceStatus) => void;
  /** Removes the mark. The class then counts as attended once it is over. */
  onClear: () => void;
}

const CHOICES: readonly AttendanceStatus[] = ['present', 'absent', 'cancelled', 'holiday'];
const CHOICE_LABELS: Record<AttendanceStatus, string> = { present: 'I attended', absent: 'I missed it', cancelled: 'Class was cancelled', holiday: 'It was a holiday' };

export function AttendanceStatusSheet({ visible, onClose, subjectName, when, current, onSelect, onClear }: AttendanceStatusSheetProps) {
  const { colors } = useTheme();
  return (
    <Sheet visible={visible} onClose={onClose} title={subjectName} message={when}>
      <View role="radiogroup" accessibilityLabel="Attendance" style={styles.choices}>
        {CHOICES.map((status) => {
          const look = statusLooks[status];
          const selected = status === current;
          return (
            <Pressable
              key={status}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => {
                triggerHaptic('success');
                onSelect(status);
                onClose();
              }}
              style={({ pressed }) => [styles.choice, { backgroundColor: pressed ? colors.border : colors.surfaceMuted, borderColor: selected ? colors.primary : 'transparent' }]}
            >
              <View style={[styles.icon, { backgroundColor: colors[look.background] }]}>
                <Icon name={look.icon} size={22} color={colors[look.color]} />
              </View>
              <Text variant="bodySemiBold" style={styles.label}>
                {CHOICE_LABELS[status]}
              </Text>
              {selected ? <Icon name="checkmark-circle" size={24} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </View>
      {current ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            onClear();
            onClose();
          }}
          style={({ pressed }) => [styles.clear, pressed ? { opacity: 0.6 } : null]}
        >
          <Text variant="bodySemiBold" tone="accent">
            Remove mark
          </Text>
        </Pressable>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  choices: { gap: spacing.sm },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, borderRadius: radius.lg, borderWidth: 2, paddingHorizontal: spacing.md },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1 },
  clear: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.lg },
});
