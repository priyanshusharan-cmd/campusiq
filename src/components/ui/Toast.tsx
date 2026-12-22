import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { layout, spacing, useTheme } from '@/theme';
import { duration } from '@/theme/motion';
import { Button } from './Button';
import { Text } from './Text';

interface ToastMessage {
  id: number;
  text: string;
  action?: { label: string; onPress: () => void };
}

interface ToastState {
  current: ToastMessage | null;
  show: (text: string, action?: ToastMessage['action']) => void;
  hide: (id: number) => void;
}

const useToastStore = create<ToastState>((set, get) => ({
  current: null,
  show: (text, action) => set({ current: { id: (get().current?.id ?? 0) + 1, text, action } }),
  hide: (id) => {
    if (get().current?.id === id) set({ current: null });
  },
}));

/** Confirms something that already happened, with an optional Undo. Errors belong next to their field. */
export const showToast = (text: string, action?: ToastMessage['action']) => useToastStore.getState().show(text, action);

const VISIBLE_MS = 4000;
/** People need longer to read and reach an Undo. */
const VISIBLE_WITH_ACTION_MS = 7000;

export function ToastHost() {
  const { colors, shadows, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToastStore((s) => s.current);
  const hide = useToastStore((s) => s.hide);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => hide(toast.id), toast.action ? VISIBLE_WITH_ACTION_MS : VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [hide, toast]);

  if (!toast) return null;
  const { action } = toast;
  return (
    <View style={[styles.host, { bottom: insets.bottom + layout.tabBarHeight + spacing.md }]}>
      <Animated.View
        key={toast.id}
        entering={FadeInDown.duration(duration.state)}
        exiting={FadeOutDown.duration(duration.press)}
        accessibilityLiveRegion="polite"
        role="status"
        style={[styles.toast, { backgroundColor: isDark ? colors.textPrimary : '#10192B', boxShadow: shadows.overlay }]}
      >
        <Text variant="bodyMedium" color={isDark ? colors.bg : '#FFFFFF'} style={styles.text}>
          {toast.text}
        </Text>
        {action ? (
          <Button
            label={action.label}
            variant="secondary"
            size="sm"
            onPress={() => {
              action.onPress();
              hide(toast.id);
            }}
          />
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: spacing.lg, pointerEvents: 'box-none' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, maxWidth: 460, minHeight: 50, borderRadius: 25, paddingVertical: 6, paddingLeft: 20, paddingRight: 8 },
  text: { flexShrink: 1, paddingRight: spacing.md },
});
