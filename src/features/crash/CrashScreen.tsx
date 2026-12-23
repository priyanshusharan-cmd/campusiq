import type { ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from '@/components/ui';
import { exportBackup } from '@/features/settings/data/exportBackup';
import { spacing, ThemeProvider, useTheme } from '@/theme';

/** Takes the place of the whole app when something in it fails, so it depends on as little as possible. */
export function CrashScreen({ retry }: ErrorBoundaryProps) {
  // The failure can come before the app has shown anything.
  useEffect(() => void SplashScreen.hideAsync(), []);
  return (
    <ThemeProvider>
      <CrashMessage onRetry={() => void retry()} />
    </ThemeProvider>
  );
}

function CrashMessage({ onRetry }: { onRetry: () => void }) {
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
          Something went wrong
        </Text>
        <Text tone="secondary" align="center">
          Your data is safe on this device. Try again first. If this screen comes back, save a backup and reopen CampusIQ.
        </Text>
        <View style={styles.buttons}>
          <Button label="Try again" size="lg" block onPress={onRetry} />
          <Button label="Save a backup" variant="quiet" block onPress={() => void save()} />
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
