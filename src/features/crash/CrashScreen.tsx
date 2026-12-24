import type { ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from '@/components/ui';
import { exportBackup } from '@/features/settings/data/exportBackup';
import { spacing, ThemeProvider, useTheme } from '@/theme';

/** Crashes since the app was opened. One can be chance, so saving a backup is only suggested from the second on. */
let crashes = 0;

/** Takes the place of the whole app when something in it fails, so it depends on as little as possible. */
export function CrashScreen({ error, retry }: ErrorBoundaryProps) {
  // Read from a connected computer, so a crash on a real phone can be traced.
  const [isRepeated] = useState(() => crashes > 0);
  useEffect(() => {
    crashes += 1;
    console.error('CampusIQ crashed:', error.message, error.stack);
  }, [error]);
  // The failure can come before the app has shown anything.
  useEffect(() => void SplashScreen.hideAsync(), []);
  return (
    <ThemeProvider>
      <CrashMessage isRepeated={isRepeated} onRetry={() => void retry()} />
    </ThemeProvider>
  );
}

function CrashMessage({ isRepeated, onRetry }: { isRepeated: boolean; onRetry: () => void }) {
  const { colors } = useTheme();
  const [problem, setProblem] = useState<string | null>(null);
  const save = async () => {
    try {
      await exportBackup();
      setProblem(null);
    } catch {
      setProblem("The backup couldn't be saved. Your data is still on this device.");
    }
  };
  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <View style={styles.content}>
        <Text variant="h1" align="center" accessibilityRole="header">
          Something Went Wrong
        </Text>
        <Text tone="secondary" align="center">
          {isRepeated ? 'It happened again. Your data is still safe on this device. Close CampusIQ and open it again.' : 'Your data is safe on this device.'}
        </Text>
        <View style={styles.buttons}>
          <Button label="Try Again" size="lg" block onPress={onRetry} />
          {isRepeated ? <Button label="Save a Backup" variant="secondary" block onPress={() => void save()} /> : null}
        </View>
        {problem ? (
          <Text variant="small" tone="danger" align="center" accessibilityLiveRegion="polite">
            {problem}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  content: { width: '100%', maxWidth: 420, gap: spacing.md },
  buttons: { gap: spacing.sm, marginTop: spacing.md },
});
