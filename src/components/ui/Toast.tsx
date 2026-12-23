import React, { useCallback, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { create } from 'zustand';
import { layout, MIN_TOUCH, radius, spacing, useTheme } from '@/theme';
import { duration, easing } from '@/theme/motion';
import { Button } from './Button';
import { Text } from './Text';

interface ToastMessage {
  id: number;
  text: string;
  action?: { label: string; onPress: () => void };
}

const useToastStore = create<{ current: ToastMessage | null }>(() => ({ current: null }));

let lastId = 0;

/**
 * For what the screen itself does not show: something deleted or replaced that can be undone, or that failed.
 * A change the student can see needs no message. Errors belong next to their field.
 */
export const showToast = (text: string, action?: ToastMessage['action']) => useToastStore.setState({ current: { id: ++lastId, text, action } });

const VISIBLE_MS = 2500;
/** People need longer to read and reach an Undo. */
const VISIBLE_WITH_ACTION_MS = 5000;
const SWIPE_AWAY = 16;
/** How far below its place the message starts and ends. */
const RISE = 12;

export function ToastHost() {
  const toast = useToastStore((s) => s.current);
  return toast ? <ToastBar key={toast.id} toast={toast} /> : null;
}

/** One line above the bottom bar. It leaves by itself, when tapped, or when swiped down. */
function ToastBar({ toast }: { toast: ToastMessage }) {
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const shown = useSharedValue(0);
  const { id, text, action } = toast;

  const leave = useCallback(() => {
    shown.set(withTiming(0, { duration: duration.state, easing: easing.out }));
    // On a timer of its own, so the message is gone even when the animation is interrupted.
    setTimeout(() => useToastStore.setState(({ current }) => (current?.id === id ? { current: null } : {})), duration.state);
  }, [id, shown]);

  useEffect(() => {
    shown.set(withTiming(1, { duration: duration.state, easing: easing.out }));
    const timer = setTimeout(leave, action ? VISIBLE_WITH_ACTION_MS : VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [action, leave, shown]);

  const swipe = Gesture.Pan()
    .activeOffsetY(SWIPE_AWAY)
    .onStart(() => scheduleOnRN(leave));
  const style = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateY: (1 - shown.value) * RISE }] }));

  return (
    <View style={[styles.host, { bottom: insets.bottom + layout.tabBarHeight + spacing.sm }]}>
      <GestureDetector gesture={swipe}>
        <Animated.View role="status" accessibilityLiveRegion="polite" style={[styles.bar, { backgroundColor: colors.raised, borderColor: colors.border, boxShadow: shadows.overlay }, style]}>
          <Pressable accessibilityHint="Closes this message" onPress={leave} style={styles.message}>
            <Text variant="smallMedium">{text}</Text>
          </Pressable>
          {action ? (
            <Button
              label={action.label}
              variant="secondary"
              size="sm"
              onPress={() => {
                action.onPress();
                leave();
              }}
              style={styles.action}
            />
          ) : null}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: layout.cardGutter, pointerEvents: 'box-none' },
  bar: { flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: 420, minHeight: 56, borderRadius: radius.lg, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth },
  message: { flex: 1, minHeight: MIN_TOUCH, justifyContent: 'center', paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
  action: { alignSelf: 'center', marginRight: spacing.sm },
});
