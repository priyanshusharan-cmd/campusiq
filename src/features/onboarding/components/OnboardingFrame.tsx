import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SkyScene } from '@/components/sky';
import { IconButton, Text } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { useTopInset } from '@/hooks/useTopInset';
import { layout, radius, spacing, useTheme } from '@/theme';

interface OnboardingFrameProps {
  /** Such as "Step 1 of 2". */
  progress: string;
  title: string;
  detail: string;
  /** The day begins with the first step. Its sun rises with the second, from 0 to 1 along its path. */
  sun?: number;
  onBack?: () => void;
  /** Pinned above the keyboard. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** Room under the text for the campus, and for the sun's path above it. */
const DAWN_HEIGHT = 184;
const SUN_HEIGHT = 226;
/** How far the white sheet rises over the hills. */
const OVERLAP = 22;

/** The sky with what this step is about, and a sheet to fill in below it. */
export function OnboardingFrame({ progress, title, detail, sun, onBack, footer, children }: OnboardingFrameProps) {
  const { colors, isDark } = useTheme();
  const { isWide, width } = useLayout();
  const insets = useSafeAreaInsets();
  const topInset = useTopInset();
  // The text wraps and grows with the student's text size, so the scene starts where it ends.
  const [textHeight, setTextHeight] = useState(topInset + 90);
  const height = textHeight + (sun === undefined ? DAWN_HEIGHT : SUN_HEIGHT);
  const gutter = { paddingHorizontal: isWide ? spacing['3xl'] : layout.gutter };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.fill, { backgroundColor: colors.surface }]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={{ height }}>
          <SkyScene mode={sun === undefined ? 'evening' : 'day'} sun={sun} width={width} height={height} dimmed={isDark} />
          <View onLayout={(event) => setTextHeight(event.nativeEvent.layout.height)} style={[styles.column, gutter, { paddingTop: topInset }]}>
            <View style={styles.bar}>
              {onBack ? <IconButton icon="chevron-back" label="Back" variant="sky" onPress={onBack} style={styles.back} /> : null}
              <Text variant="bodySemiBold" color={colors.white} accessibilityLiveRegion="polite">
                {progress}
              </Text>
            </View>
            <Text variant="h1" color={colors.white} heading>
              {title}
            </Text>
            <Text variant="bodyMedium" color={colors.white}>
              {detail}
            </Text>
          </View>
        </View>
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <View style={[styles.column, gutter]}>{children}</View>
        </View>
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.divider, paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
          <View style={[styles.column, styles.footerContent, gutter]}>{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 1 },
  column: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  back: { marginLeft: -4 },
  sheet: { flexGrow: 1, marginTop: -OVERLAP, paddingVertical: 22, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderCurve: 'continuous' },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.md },
  footerContent: { gap: spacing.sm },
});
