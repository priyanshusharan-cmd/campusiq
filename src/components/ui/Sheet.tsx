import React, { useEffect } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppLocked } from '@/hooks/useAppLocked';
import { useLayout } from '@/hooks/useLayout';
import { radius, spacing, useTheme } from '@/theme';
import { duration, easing } from '@/theme/motion';
import { IconButton } from './IconButton';
import { Text } from './Text';

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  message?: string;
  children: React.ReactNode;
  /** Stays pinned under the scrolling content. */
  footer?: React.ReactNode;
}

const DISMISS_DISTANCE = 110;
const DISMISS_VELOCITY = 900;

/** Bottom sheet on phones, centred dialog on wide screens. Drag the handle, tap outside or press Escape to close. */
export function Sheet({ visible, onClose, title, message, children, footer }: SheetProps) {
  const { colors, shadows } = useTheme();
  const { isWide } = useLayout();
  const isLocked = useAppLocked();
  const insets = useSafeAreaInsets();
  const offset = useSharedValue(0);

  useEffect(() => {
    if (visible) offset.set(0);
  }, [offset, visible]);

  const drag = Gesture.Pan()
    .enabled(!isWide)
    .onUpdate((event) => offset.set(Math.max(0, event.translationY)))
    .onEnd((event) => {
      if (event.translationY > DISMISS_DISTANCE || event.velocityY > DISMISS_VELOCITY) {
        offset.set(withTiming(900, { duration: duration.sheet, easing: easing.out }));
        scheduleOnRN(onClose);
      } else {
        offset.set(withSpring(0, { duration: 300, dampingRatio: 1 }));
      }
    });
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));

  return (
    <Modal visible={visible && !isLocked} transparent animationType={isWide ? 'fade' : 'slide'} onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={styles.fill}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.fill, isWide ? styles.centre : styles.bottom]}>
          <Pressable accessibilityLabel="Close" accessibilityRole="button" style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} onPress={onClose} />
          <Animated.View
            accessibilityViewIsModal
            style={[styles.sheet, isWide ? styles.dialog : styles.drawer, { backgroundColor: colors.surface, boxShadow: shadows.overlay, paddingBottom: isWide ? spacing.xl : Math.max(insets.bottom, spacing.lg) }, dragStyle]}
          >
            <GestureDetector gesture={drag}>
              <View>
                {isWide ? null : <View style={[styles.handle, { backgroundColor: colors.border }]} />}
                <View style={styles.header}>
                  <View style={styles.titles}>
                    <Text variant="h2" heading>
                      {title}
                    </Text>
                    {message ? (
                      <Text variant="body" tone="secondary">
                        {message}
                      </Text>
                    ) : null}
                  </View>
                  <IconButton icon="close" label="Close" variant="filled" onPress={onClose} />
                </View>
              </View>
            </GestureDetector>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bottom: { justifyContent: 'flex-end' },
  centre: { justifyContent: 'center', alignItems: 'center', padding: spacing['2xl'] },
  sheet: { maxHeight: '90%', width: '100%' },
  drawer: { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderCurve: 'continuous' },
  dialog: { maxWidth: 480, borderRadius: radius.sheet, borderCurve: 'continuous', paddingTop: spacing.sm },
  handle: { alignSelf: 'center', width: 38, height: 5, borderRadius: 3, marginTop: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, paddingLeft: spacing.xl, paddingRight: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md },
  titles: { flex: 1, gap: 2, paddingTop: 6 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { paddingHorizontal: spacing.xl, paddingBottom: spacing.sm, gap: spacing.md },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, gap: spacing.sm },
});
