import { useRouter } from '@/platform/router';
import React from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLayout } from '@/hooks/useLayout';
import { useTopInset } from '@/hooks/useTopInset';
import { layout, MIN_TOUCH, spacing, useTheme } from '@/theme';
import { IconButton } from './IconButton';
import { Text } from './Text';

interface ScreenProps {
  title: string;
  subtitle?: string;
  /** Tab screens have no back button. */
  back?: boolean;
  /** Replaces going back, for screens that must confirm first. */
  onBack?: () => void;
  /** Buttons at the right of the title. */
  actions?: React.ReactNode;
  /** Pinned above the keyboard, for the main action of a form. */
  footer?: React.ReactNode;
  /** `page` uses the full desktop width; `reading` keeps one comfortable column. */
  width?: 'reading' | 'page';
  /** Turn off when the screen brings its own list or scroll view. */
  scroll?: boolean;
  /** Lets a form scroll to the field that needs fixing. */
  scrollProps?: ScrollViewProps & { ref?: React.Ref<ScrollView> };
  contentStyle?: StyleProp<ViewStyle>;
  /** The bottom bar is below this screen and already keeps clear of the edge of the phone. */
  isTab?: boolean;
  children: React.ReactNode;
}

/** Room for the longest word, so that actions wrap below a title instead of breaking it. */
const getTitleWidth = (title: string) => Math.max(...title.split(' ').map((word) => word.length)) * 16;

/** The frame of every screen: safe areas, title, scrolling, keyboard and desktop width. */
export function Screen({ title, subtitle, back = true, onBack, actions, footer, width = 'reading', scroll = true, scrollProps, isTab = false, contentStyle, children }: ScreenProps) {
  const { colors } = useTheme();
  const { isWide } = useLayout();
  const insets = useSafeAreaInsets();
  const topInset = useTopInset();
  const router = useRouter();
  const maxWidth = width === 'page' ? layout.pageMaxWidth : layout.contentMaxWidth;
  const column = [styles.column, { maxWidth }];
  const gutter = isWide ? spacing['2xl'] : layout.cardGutter;

  const header = (
    <View style={[column, styles.header, { paddingTop: topInset, paddingHorizontal: isWide ? spacing['2xl'] : layout.gutter }]}>
      {back ? <IconButton icon="chevron-back" label="Back" onPress={onBack ?? router.back} style={[styles.back, { backgroundColor: colors.surface }]} /> : null}
      <View style={[styles.titles, { minWidth: getTitleWidth(title) }]}>
        <Text variant="h1" heading>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="body" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.fill, { backgroundColor: colors.bg }]}>
      {scroll ? (
        <ScrollView
          {...scrollProps}
          style={styles.fill}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: footer ? spacing['2xl'] : insets.bottom + spacing['3xl'] }}
        >
          {header}
          <View style={[column, styles.content, { paddingHorizontal: gutter }, contentStyle]}>{children}</View>
        </ScrollView>
      ) : (
        <>
          {header}
          <View style={[styles.fill, column, { paddingHorizontal: gutter }, contentStyle]}>{children}</View>
        </>
      )}
      {footer ? (
        <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.divider, paddingBottom: isTab ? spacing.md : Math.max(insets.bottom, spacing.md) }]}>
          <View style={[column, styles.footerContent, { paddingHorizontal: isWide ? spacing['2xl'] : layout.gutter }]}>{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'flex-start', flexWrap: 'wrap', columnGap: spacing.sm, rowGap: spacing.md, paddingBottom: spacing.lg },
  back: { marginLeft: -4 },
  // The first line is centred on the back button and the actions, however many lines follow.
  titles: { flex: 1, gap: 2, paddingTop: (MIN_TOUCH - 38) / 2 },
  actions: { flexDirection: 'row', alignItems: 'center', minHeight: MIN_TOUCH, gap: spacing.sm },
  content: { gap: spacing['2xl'] },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.md },
  footerContent: { gap: spacing.sm },
});
