import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Image, StyleSheet, View } from 'react-native';
import { Button, Text } from '@/components/ui';
import * as LocalAuthentication from '@/platform/localAuthentication';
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
  const prompting = useRef(false);

  const prompt = useCallback(async () => {
    if (prompting.current) return;
    prompting.current = true;
    if (await unlock()) setUnlocked(true);
    prompting.current = false;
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

  if (!enabled || unlocked) return <>{children}</>;
  return (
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
}

const styles = StyleSheet.create({
  lock: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing['3xl'], gap: spacing.sm },
  logo: { width: 104, height: 104, marginBottom: spacing.md },
  button: { alignSelf: 'center', marginTop: spacing.lg },
});
