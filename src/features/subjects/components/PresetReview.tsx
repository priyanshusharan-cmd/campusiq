import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, RowGroup, Section, Text } from '@/components/ui';
import { spacing, useTheme } from '@/theme';
import type { PresetCourse } from '../presets';
import { countOf } from '../subjectData';

interface PresetReviewProps {
  courses: readonly PresetCourse[];
  chosen: ReadonlySet<PresetCourse>;
  onToggle: (course: PresetCourse) => void;
}

/** The courses of a list, each of which can be left out. */
export function PresetReview({ courses, chosen, onToggle }: PresetReviewProps) {
  const { colors } = useTheme();
  const hasOptional = courses.some((course) => course.credits === 0);

  return (
    <Section title="Pick what you take" footnote={hasOptional ? 'Courses with no credits start unticked. Tick the ones you take. You can rename a course after adding it.' : undefined}>
      <RowGroup>
        {courses.map((course) => {
          const isChosen = chosen.has(course);
          return (
            <Pressable
              key={`${course.code}-${course.name}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isChosen }}
              accessibilityLabel={`${course.name}, ${countOf(course.credits, 'credit')}`}
              onPress={() => onToggle(course)}
              style={({ pressed }) => [styles.row, pressed ? { backgroundColor: colors.surfacePressed } : null]}
            >
              <Icon name={isChosen ? 'checkbox' : 'square-outline'} size={24} color={isChosen ? colors.primary : colors.textTertiary} />
              <View style={styles.text}>
                <Text variant="bodySemiBold">{course.name}</Text>
                <Text variant="small" tone="secondary">
                  {`${course.code}, ${countOf(course.credits, 'credit')}`}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </RowGroup>
    </Section>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
  text: { flex: 1, minWidth: 0, gap: 1 },
});
