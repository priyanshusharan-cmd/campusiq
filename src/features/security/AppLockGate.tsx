import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Image, StyleSheet, View } from 'react-native';
import { Button, Text } from '@/components/ui';
import * as LocalAuthentication from '@/platform/localAuthentication';
import { AppLockedContext } from '@/hooks/useAppLocked';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { spacing, useTheme } from '@/theme';
import logo from '@/assets/images/logo-transparent.png';

/** Resolves to true when the student may see the app. */
async function unlock(): Promise<boolean> {
  const canAuthenticate = (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  // Without a passcode or biometrics on the device there is nothing to ask for, and no other way back in.
  if (!canAuthenticate) return true;
  try {
    const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock CampusIQ', fallbackLabel: 'Use passcode' });
    return result.success;
  } catch {
    return false;
  }
}

/** Hides the app until the student unlocks it, on launch and after it was in the background. */
export function AppLockGate({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const enabled = useSettingsStore((s) => s.appLockEnabled);
  const [unlocked, setUnlocked] = useState(!enabled);
  // Not shown before the first unlock. Afterwards it stays mounted, so unsaved work survives the lock.
  const [wasUnlocked, setWasUnlocked] = useState(!enabled);
  const prompting = useRef(false);

  const prompt = useCallback(async () => {
    if (prompting.current) return;
    prompting.current = true;
    try {
      if (!(await unlock())) return;
      setUnlocked(true);
      setWasUnlocked(true);
    } finally {
      prompting.current = false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    if (!unlocked) void prompt();
    const subscription = AppState.addEventListener('change', (state) => {
      // The biometric prompt itself makes the app "inactive", so only "background" locks.
      if (state === 'background') setUnlocked(false);
      if (state === 'active' && !unlocked) void prompt();
    });
    return () => subscription.remove();
  }, [enabled, prompt, unlocked]);

  const locked = enabled && !unlocked;
  const lockScreen = (
    <View style={[styles.lock, { backgroundColor: colors.bg }]}>
      <Image source={logo} style={styles.logo} accessibilityIgnoresInvertColors />
      <Text variant="h2" heading align="center">
        CampusIQ is locked
      </Text>
      <Text tone="secondary" align="center">
        Unlock it to see your classes, attendance and grades.
      </Text>
      <Button label="Unlock" icon="lock-open-outline" onPress={() => void prompt()} style={styles.button} />
    </View>
  );

  return (
    <AppLockedContext value={locked}>
      {wasUnlocked || !enabled ? (
        <View style={styles.app} aria-hidden={locked} importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'} pointerEvents={locked ? 'none' : 'auto'}>
          {children}
        </View>
      ) : null}
      {locked ? lockScreen : null}
    </AppLockedContext>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1 },
  lock: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: spacing['3xl'], gap: spacing.sm },
  logo: { width: 104, height: 104, marginBottom: spacing.md },
  button: { alignSelf: 'center', marginTop: spacing.lg },
});
