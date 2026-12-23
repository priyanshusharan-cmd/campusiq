import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { useTopInset } from '@/hooks/useTopInset';
import { layout, spacing, useTheme } from '@/theme';

interface TimetableFrameProps {
  /** Buttons at the right of the title. */
  actions?: React.ReactNode;
  children: React.ReactNode;
}

/** A white page on phones, where the timeline runs from edge to edge. Laptops keep the usual pale ground with cards. */
export function TimetableFrame({ actions, children }: TimetableFrameProps) {
  const { colors } = useTheme();
  const { isWide } = useLayout();
  const topInset = useTopInset();

  return (
    <ScrollView style={{ backgroundColor: isWide ? colors.bg : colors.surface }} contentContainerStyle={[styles.content, isWide ? styles.wide : null, { paddingTop: topInset }]}>
      <View style={[styles.header, isWide ? null : styles.inset]}>
        <Text variant="h1" heading style={styles.title}>
          Timetable
        </Text>
        {actions}
      </View>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: spacing.md, paddingBottom: spacing['3xl'] },
  wide: { width: '100%', maxWidth: layout.pageMaxWidth, alignSelf: 'center', paddingHorizontal: spacing['2xl'] },
  header: { flexDirection: 'row', alignItems: 'center', height: 40, gap: spacing.xs },
  title: { flex: 1 },
  inset: { paddingHorizontal: layout.gutter },
});
